import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/requireAuth';
import { requireAdmin } from '../middleware/requireAdmin';
import { hashPassword } from '../lib/auth';
import { audit } from '../lib/audit';

const router = Router();

router.use(requireAuth);

router.get('/', requireAdmin, async (_req, res) => {
  const users = await prisma.user.findMany({
    orderBy: { name: 'asc' },
    select: { id: true, email: true, name: true, role: true, active: true, createdAt: true },
  });
  res.json({ users });
});

const createSchema = z.object({
  email: z.string().email(),
  name: z.string().min(2),
  password: z.string().min(6),
  role: z.enum(['ADMIN', 'COLLABORATOR']).default('COLLABORATOR'),
});

router.post('/', requireAdmin, async (req, res) => {
  const parsed = createSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos', details: parsed.error.flatten() });

  const { email, name, password, role } = parsed.data;
  const exists = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (exists) return res.status(409).json({ error: 'E-mail já cadastrado' });

  const user = await prisma.user.create({
    data: {
      email: email.toLowerCase(),
      name,
      password: await hashPassword(password),
      role,
    },
    select: { id: true, email: true, name: true, role: true, active: true, createdAt: true },
  });

  await audit(req, 'user_create', req.user!.id, { targetUserId: user.id, email, role });
  res.status(201).json({ user });
});

const updateSchema = z.object({
  name: z.string().min(2).optional(),
  email: z.string().email().optional(),
  role: z.enum(['ADMIN', 'COLLABORATOR']).optional(),
  active: z.boolean().optional(),
  password: z.string().min(6).optional(),
});

router.patch('/:id', requireAdmin, async (req, res) => {
  const parsed = updateSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos' });

  const data: Record<string, unknown> = { ...parsed.data };
  if (parsed.data.password) data.password = await hashPassword(parsed.data.password);
  if (parsed.data.email) data.email = parsed.data.email.toLowerCase();

  try {
    const user = await prisma.user.update({
      where: { id: req.params.id },
      data,
      select: { id: true, email: true, name: true, role: true, active: true, createdAt: true },
    });
    await audit(req, 'user_update', req.user!.id, { targetUserId: user.id, fields: Object.keys(parsed.data) });
    res.json({ user });
  } catch {
    res.status(404).json({ error: 'Usuário não encontrado' });
  }
});

router.delete('/:id', requireAdmin, async (req, res) => {
  if (req.params.id === req.user!.id) return res.status(400).json({ error: 'Você não pode desativar a si mesmo' });
  try {
    await prisma.user.update({ where: { id: req.params.id }, data: { active: false } });
    await audit(req, 'user_deactivate', req.user!.id, { targetUserId: req.params.id });
    res.json({ ok: true });
  } catch {
    res.status(404).json({ error: 'Usuário não encontrado' });
  }
});

export default router;
