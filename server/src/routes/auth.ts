import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { clearAuthCookie, setAuthCookie, signToken, verifyPassword } from '../lib/auth';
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

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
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

router.post('/logout', requireAuth, async (req, res) => {
  await audit(req, 'logout', req.user!.id);
  clearAuthCookie(res);
  res.json({ ok: true });
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
