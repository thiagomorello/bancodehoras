import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/requireAuth';
import { requireAdmin } from '../middleware/requireAdmin';
import { audit } from '../lib/audit';

const router = Router();
router.use(requireAuth);

router.get('/', async (_req, res) => {
  const clients = await prisma.client.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, name: true, active: true, createdAt: true },
  });
  res.json({ clients });
});

const createSchema = z.object({ name: z.string().min(2) });

router.post('/', requireAdmin, async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos' });
  const client = await prisma.client.create({ data: { name: parsed.data.name } });
  await audit(req, 'client_create', req.user!.id, { clientId: client.id });
  res.status(201).json({ client });
});

const updateSchema = z.object({ name: z.string().min(2).optional(), active: z.boolean().optional() });

router.patch('/:id', requireAdmin, async (req, res) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos' });
  try {
    const client = await prisma.client.update({ where: { id: req.params.id }, data: parsed.data });
    await audit(req, 'client_update', req.user!.id, { clientId: client.id });
    res.json({ client });
  } catch {
    res.status(404).json({ error: 'Cliente não encontrado' });
  }
});

router.delete('/:id', requireAdmin, async (req, res) => {
  try {
    await prisma.client.update({ where: { id: req.params.id }, data: { active: false } });
    await audit(req, 'client_deactivate', req.user!.id, { clientId: req.params.id });
    res.json({ ok: true });
  } catch {
    res.status(404).json({ error: 'Cliente não encontrado' });
  }
});

export default router;
