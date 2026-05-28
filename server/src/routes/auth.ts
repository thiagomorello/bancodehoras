import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { clearAuthCookie, hashPassword, setAuthCookie, signToken, verifyPassword } from '../lib/auth';
import { requireAuth } from '../middleware/requireAuth';
import { audit } from '../lib/audit';

const router = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitas tentativas. Tente novamente em 15 minutos.' },
});

const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Muitos registros. Tente novamente em 1 hora.' },
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Nome muito curto'),
  email: z.string().email(),
  password: z.string().min(6, 'Senha deve ter no mínimo 6 caracteres'),
});

router.post('/login', loginLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Dados inválidos' });

  const { email, password } = parsed.data;
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });

  if (!user || !user.active) {
    await audit(req, 'login_failed', null, { email });
    return res.status(401).json({ error: 'Credenciais inválidas' });
  }

  const ok = await verifyPassword(password, user.password);
  if (!ok) {
    await audit(req, 'login_failed', user.id, { email });
    return res.status(401).json({ error: 'Credenciais inválidas' });
  }

  const token = signToken(user.id, user.role as 'ADMIN' | 'COLLABORATOR');
  setAuthCookie(res, token);
  await audit(req, 'login_success', user.id);

  res.json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
});

router.post('/register', registerLimiter, async (req, res) => {
  if (process.env.ALLOW_REGISTRATION === 'false') {
    return res.status(403).json({ error: 'Registro público desativado. Peça para um administrador criar sua conta.' });
  }

  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Dados inválidos' });
  }

  const email = parsed.data.email.toLowerCase();
  const name = parsed.data.name.trim();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: 'E-mail já cadastrado' });
  }

  const userCount = await prisma.user.count();
  const role: 'ADMIN' | 'COLLABORATOR' = userCount === 0 ? 'ADMIN' : 'COLLABORATOR';

  const user = await prisma.user.create({
    data: {
      email,
      name,
      password: await hashPassword(parsed.data.password),
      role,
      active: true,
    },
  });

  const token = signToken(user.id, role);
  setAuthCookie(res, token);
  await audit(req, 'user_registered', user.id, { role, bootstrap: userCount === 0 });

  res.status(201).json({
    user: { id: user.id, email: user.email, name: user.name, role: user.role },
  });
});

router.post('/logout', requireAuth, async (req, res) => {
  await audit(req, 'logout', req.user!.id);
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
