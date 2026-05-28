import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/requireAuth';
import { requireAdmin } from '../middleware/requireAdmin';
import { audit } from '../lib/audit';
import { calculateHours, isValidHHMM } from '../lib/hours';
import { endOfDayTZ, parseLocalDate, startOfDayTZ } from '../lib/tz';

const router = Router();
router.use(requireAuth);

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve ser YYYY-MM-DD');
const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Hora deve ser HH:mm');

const createRegularSchema = z.object({
  date: dateStr,
  startTime: hhmm,
  endTime: hhmm,
  clientId: z.string().min(1),
});

const createAdjustmentSchema = z.object({
  userId: z.string().min(1),
  date: dateStr,
  hours: z.number().refine((n) => n !== 0, 'Horas não podem ser zero'),
  description: z.string().min(2),
  clientId: z.string().optional().nullable(),
});

router.get('/', async (req, res) => {
  const isAdmin = req.user!.role === 'ADMIN';
  const userId = (req.query.userId as string) || (isAdmin ? undefined : req.user!.id);
  const status = req.query.status as 'PENDING' | 'APPROVED' | 'REJECTED' | undefined;
  const from = req.query.from as string | undefined;
  const to = req.query.to as string | undefined;

  if (!isAdmin && userId !== req.user!.id) {
    return res.status(403).json({ error: 'Sem permissão' });
  }

  const where: any = {};
  if (userId) where.userId = userId;
  if (status) where.status = status;
  if (from || to) {
    where.date = {};
    if (from) where.date.gte = startOfDayTZ(from);
    if (to) where.date.lte = endOfDayTZ(to);
  }

  const entries = await prisma.hourEntry.findMany({
    where,
    orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
    include: {
      user: { select: { id: true, name: true, email: true } },
      client: { select: { id: true, name: true } },
      reviewedBy: { select: { id: true, name: true } },
    },
  });

  res.json({ entries });
});

router.post('/', async (req, res) => {
  const isAdmin = req.user!.role === 'ADMIN';

  if (isAdmin && req.body.type === 'ADJUSTMENT') {
    const parsed = createAdjustmentSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos', details: parsed.error.flatten() });

    const { userId, date, hours, description, clientId } = parsed.data;
    const target = await prisma.user.findUnique({ where: { id: userId } });
    if (!target) return res.status(404).json({ error: 'Colaborador não encontrado' });

    const entry = await prisma.hourEntry.create({
      data: {
        userId,
        clientId: clientId || null,
        date: parseLocalDate(date),
        hours,
        description,
        type: 'ADJUSTMENT',
        status: 'APPROVED',
        reviewedById: req.user!.id,
        reviewedAt: new Date(),
      },
      include: { user: { select: { id: true, name: true } }, client: { select: { id: true, name: true } } },
    });
    await audit(req, 'entry_adjustment', req.user!.id, { entryId: entry.id, userId, hours });
    return res.status(201).json({ entry });
  }

  const parsed = createRegularSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos', details: parsed.error.flatten() });

  const { date, startTime, endTime, clientId } = parsed.data;
  if (!isValidHHMM(startTime) || !isValidHHMM(endTime)) {
    return res.status(400).json({ error: 'Horários inválidos' });
  }

  const client = await prisma.client.findUnique({ where: { id: clientId } });
  if (!client || !client.active) return res.status(400).json({ error: 'Cliente inválido' });

  let hours: number;
  try {
    hours = calculateHours(date, startTime, endTime);
  } catch (e: any) {
    return res.status(400).json({ error: e.message });
  }

  const entry = await prisma.hourEntry.create({
    data: {
      userId: req.user!.id,
      clientId,
      date: parseLocalDate(date),
      startTime,
      endTime,
      hours,
      type: 'REGULAR',
      status: 'PENDING',
    },
    include: { client: { select: { id: true, name: true } } },
  });
  await audit(req, 'entry_create', req.user!.id, { entryId: entry.id, hours });
  res.status(201).json({ entry });
});

const patchSchema = z.object({
  date: dateStr.optional(),
  startTime: hhmm.optional(),
  endTime: hhmm.optional(),
  clientId: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  hours: z.number().optional(),
});

router.patch('/:id', async (req, res) => {
  const entry = await prisma.hourEntry.findUnique({ where: { id: req.params.id } });
  if (!entry) return res.status(404).json({ error: 'Lançamento não encontrado' });

  const isAdmin = req.user!.role === 'ADMIN';
  const isOwner = entry.userId === req.user!.id;

  if (!isAdmin) {
    if (!isOwner) return res.status(403).json({ error: 'Sem permissão' });
    if (entry.status !== 'PENDING') return res.status(400).json({ error: 'Só é possível editar lançamentos pendentes' });
  }

  const parsed = patchSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos' });

  const data: any = {};
  if (parsed.data.date) data.date = parseLocalDate(parsed.data.date);
  if (parsed.data.clientId !== undefined) data.clientId = parsed.data.clientId || null;
  if (parsed.data.description !== undefined) data.description = parsed.data.description;
  if (parsed.data.startTime) data.startTime = parsed.data.startTime;
  if (parsed.data.endTime) data.endTime = parsed.data.endTime;

  const finalDate = parsed.data.date || entry.date;
  const finalStart = parsed.data.startTime ?? entry.startTime;
  const finalEnd = parsed.data.endTime ?? entry.endTime;

  if (entry.type === 'REGULAR' && finalStart && finalEnd) {
    try {
      data.hours = calculateHours(finalDate as any, finalStart, finalEnd);
    } catch (e: any) {
      return res.status(400).json({ error: e.message });
    }
  } else if (entry.type === 'ADJUSTMENT' && typeof parsed.data.hours === 'number') {
    data.hours = parsed.data.hours;
  }

  const updated = await prisma.hourEntry.update({
    where: { id: entry.id },
    data,
    include: { user: { select: { id: true, name: true } }, client: { select: { id: true, name: true } } },
  });
  await audit(req, 'entry_update', req.user!.id, { entryId: entry.id });
  res.json({ entry: updated });
});

const approveSchema = z.object({
  date: dateStr.optional(),
  startTime: hhmm.optional(),
  endTime: hhmm.optional(),
  clientId: z.string().optional(),
});

router.post('/:id/approve', requireAdmin, async (req, res) => {
  const entry = await prisma.hourEntry.findUnique({ where: { id: req.params.id } });
  if (!entry) return res.status(404).json({ error: 'Lançamento não encontrado' });

  const parsed = approveSchema.safeParse(req.body || {});
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos' });

  const data: any = {
    status: 'APPROVED',
    reviewedById: req.user!.id,
    reviewedAt: new Date(),
    rejectionReason: null,
  };

  if (parsed.data.date) data.date = parseLocalDate(parsed.data.date);
  if (parsed.data.clientId) data.clientId = parsed.data.clientId;
  if (parsed.data.startTime) data.startTime = parsed.data.startTime;
  if (parsed.data.endTime) data.endTime = parsed.data.endTime;

  const finalDate = parsed.data.date || entry.date;
  const finalStart = parsed.data.startTime ?? entry.startTime;
  const finalEnd = parsed.data.endTime ?? entry.endTime;

  if (entry.type === 'REGULAR' && finalStart && finalEnd) {
    try {
      data.hours = calculateHours(finalDate as any, finalStart, finalEnd);
    } catch (e: any) {
      return res.status(400).json({ error: e.message });
    }
  }

  const updated = await prisma.hourEntry.update({
    where: { id: entry.id },
    data,
    include: { user: { select: { id: true, name: true } }, client: { select: { id: true, name: true } } },
  });
  await audit(req, 'entry_approve', req.user!.id, { entryId: entry.id });
  res.json({ entry: updated });
});

const rejectSchema = z.object({ rejectionReason: z.string().min(2) });

router.post('/:id/reject', requireAdmin, async (req, res) => {
  const parsed = rejectSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Motivo obrigatório' });

  try {
    const updated = await prisma.hourEntry.update({
      where: { id: req.params.id },
      data: {
        status: 'REJECTED',
        rejectionReason: parsed.data.rejectionReason,
        reviewedById: req.user!.id,
        reviewedAt: new Date(),
      },
      include: { user: { select: { id: true, name: true } } },
    });
    await audit(req, 'entry_reject', req.user!.id, { entryId: req.params.id });
    res.json({ entry: updated });
  } catch {
    res.status(404).json({ error: 'Lançamento não encontrado' });
  }
});

router.delete('/:id', async (req, res) => {
  const entry = await prisma.hourEntry.findUnique({ where: { id: req.params.id } });
  if (!entry) return res.status(404).json({ error: 'Lançamento não encontrado' });

  const isAdmin = req.user!.role === 'ADMIN';
  if (!isAdmin && (entry.userId !== req.user!.id || entry.status !== 'PENDING')) {
    return res.status(403).json({ error: 'Sem permissão' });
  }

  await prisma.hourEntry.delete({ where: { id: entry.id } });
  await audit(req, 'entry_delete', req.user!.id, { entryId: entry.id });
  res.json({ ok: true });
});

export default router;
