import type { Request, Response, NextFunction } from 'express';
import { COOKIE_NAME, REFRESH_THRESHOLD_MS, signToken, setAuthCookie, verifyToken } from '../lib/auth';
import { prisma } from '../lib/prisma';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        name: string;
        role: 'ADMIN' | 'COLLABORATOR';
      };
    }
  }
}

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const token = req.cookies?.[COOKIE_NAME];
    if (!token) return res.status(401).json({ error: 'Não autenticado' });

    let payload;
    try {
      payload = verifyToken(token);
    } catch {
      return res.status(401).json({ error: 'Sessão expirada' });
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: { id: true, email: true, name: true, role: true, active: true },
    });

    if (!user || !user.active) {
      return res.status(401).json({ error: 'Usuário inválido ou desativado' });
    }

    const role = user.role as 'ADMIN' | 'COLLABORATOR';
    req.user = { id: user.id, email: user.email, name: user.name, role };

    const msUntilExp = payload.exp * 1000 - Date.now();
    if (msUntilExp > 0 && msUntilExp < REFRESH_THRESHOLD_MS) {
      const fresh = signToken(user.id, role);
      setAuthCookie(res, fresh);
    }

    next();
  } catch (err) {
    console.error('[requireAuth]', err);
    res.status(500).json({ error: 'Erro interno' });
  }
}
