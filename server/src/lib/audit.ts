import type { Request } from 'express';
import { prisma } from './prisma';

export async function audit(
  req: Request,
  action: string,
  userId?: string | null,
  metadata?: Record<string, unknown>
) {
  try {
    await prisma.auditLog.create({
      data: {
        userId: userId ?? null,
        action,
        metadata: metadata ? JSON.stringify(metadata) : null,
        ip: (req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() || req.ip || null) as string | null,
        userAgent: req.headers['user-agent'] || null,
      },
    });
  } catch (err) {
    console.error('[audit] erro ao gravar log:', err);
  }
}
