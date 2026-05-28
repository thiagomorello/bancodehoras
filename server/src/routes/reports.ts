import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/requireAuth';
import { requireAdmin } from '../middleware/requireAdmin';
import { endOfDayTZ, endOfMonthTZ, formatDateTZ, monthKeyTZ, nowTZ, startOfDayTZ, startOfMonthTZ } from '../lib/tz';

const router = Router();
router.use(requireAuth);

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const periodSchema = z.object({
  userId: z.string().optional(),
  from: dateStr,
  to: dateStr,
});

router.get('/detail', async (req, res) => {
  const parsed = periodSchema.safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: 'Período inválido (from/to em YYYY-MM-DD)' });

  const isAdmin = req.user!.role === 'ADMIN';
  const userId = parsed.data.userId || req.user!.id;
  if (!isAdmin && userId !== req.user!.id) return res.status(403).json({ error: 'Sem permissão' });

  const fromD = startOfDayTZ(parsed.data.from);
  const toD = endOfDayTZ(parsed.data.to);

  const [user, entries, allApproved] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { id: true, name: true, email: true, role: true } }),
    prisma.hourEntry.findMany({
      where: { userId, date: { gte: fromD, lte: toD } },
      orderBy: { date: 'asc' },
      include: { client: { select: { id: true, name: true } } },
    }),
    prisma.hourEntry.aggregate({
      where: { userId, status: 'APPROVED' },
      _sum: { hours: true },
    }),
  ]);

  if (!user) return res.status(404).json({ error: 'Colaborador não encontrado' });

  const totalPeriod = entries
    .filter((e) => e.status === 'APPROVED')
    .reduce((acc, e) => acc + e.hours, 0);

  res.json({
    user,
    period: { from: parsed.data.from, to: parsed.data.to },
    entries: entries.map(serializeEntry),
    totals: {
      periodApproved: round2(totalPeriod),
      accumulatedHistorical: round2(allApproved._sum.hours || 0),
    },
  });
});

router.get('/summary', requireAdmin, async (req, res) => {
  const parsed = z.object({ from: dateStr, to: dateStr }).safeParse(req.query);
  if (!parsed.success) return res.status(400).json({ error: 'Período inválido' });

  const fromD = startOfDayTZ(parsed.data.from);
  const toD = endOfDayTZ(parsed.data.to);

  const users = await prisma.user.findMany({
    where: { active: true, role: 'COLLABORATOR' },
    select: { id: true, name: true, email: true },
    orderBy: { name: 'asc' },
  });

  const rows = await Promise.all(
    users.map(async (u) => {
      const [periodApproved, accumulated] = await Promise.all([
        prisma.hourEntry.aggregate({
          where: { userId: u.id, status: 'APPROVED', date: { gte: fromD, lte: toD } },
          _sum: { hours: true },
        }),
        prisma.hourEntry.aggregate({
          where: { userId: u.id, status: 'APPROVED' },
          _sum: { hours: true },
        }),
      ]);
      return {
        user: u,
        periodApproved: round2(periodApproved._sum.hours || 0),
        accumulatedHistorical: round2(accumulated._sum.hours || 0),
      };
    })
  );

  res.json({ period: { from: parsed.data.from, to: parsed.data.to }, rows });
});

router.get('/collaborator/:id', async (req, res) => {
  const targetId = req.params.id;
  const isAdmin = req.user!.role === 'ADMIN';
  if (!isAdmin && targetId !== req.user!.id) return res.status(403).json({ error: 'Sem permissão' });

  const user = await prisma.user.findUnique({
    where: { id: targetId },
    select: { id: true, name: true, email: true, role: true, active: true, createdAt: true },
  });
  if (!user) return res.status(404).json({ error: 'Colaborador não encontrado' });

  const now = nowTZ();
  const thisMonthStart = startOfMonthTZ(now.toDate());
  const thisMonthEnd = endOfMonthTZ(now.toDate());
  const lastMonthDate = now.subtract(1, 'month').toDate();
  const lastMonthStart = startOfMonthTZ(lastMonthDate);
  const lastMonthEnd = endOfMonthTZ(lastMonthDate);
  const sixMonthsAgoStart = startOfMonthTZ(now.subtract(5, 'month').toDate());

  const [
    accumulatedAgg,
    pendingAgg,
    rejectedAgg,
    approvedAgg,
    adjustmentsAgg,
    negativeAdjAgg,
    thisMonthAgg,
    lastMonthAgg,
    sixMonthEntries,
    byClientGroup,
    byStatusGroup,
    recentEntries,
  ] = await Promise.all([
    prisma.hourEntry.aggregate({ where: { userId: targetId, status: 'APPROVED' }, _sum: { hours: true } }),
    prisma.hourEntry.aggregate({ where: { userId: targetId, status: 'PENDING' }, _sum: { hours: true } }),
    prisma.hourEntry.aggregate({ where: { userId: targetId, status: 'REJECTED' }, _sum: { hours: true } }),
    prisma.hourEntry.aggregate({
      where: { userId: targetId, status: 'APPROVED', type: 'REGULAR' },
      _sum: { hours: true },
    }),
    prisma.hourEntry.aggregate({
      where: { userId: targetId, type: 'ADJUSTMENT', status: 'APPROVED' },
      _sum: { hours: true },
    }),
    prisma.hourEntry.aggregate({
      where: { userId: targetId, type: 'ADJUSTMENT', status: 'APPROVED', hours: { lt: 0 } },
      _sum: { hours: true },
    }),
    prisma.hourEntry.aggregate({
      where: { userId: targetId, status: 'APPROVED', date: { gte: thisMonthStart, lte: thisMonthEnd } },
      _sum: { hours: true },
    }),
    prisma.hourEntry.aggregate({
      where: { userId: targetId, status: 'APPROVED', date: { gte: lastMonthStart, lte: lastMonthEnd } },
      _sum: { hours: true },
    }),
    prisma.hourEntry.findMany({
      where: { userId: targetId, status: 'APPROVED', date: { gte: sixMonthsAgoStart } },
      select: { date: true, hours: true, type: true },
    }),
    prisma.hourEntry.groupBy({
      by: ['clientId'],
      where: { userId: targetId, status: 'APPROVED' },
      _sum: { hours: true },
    }),
    prisma.hourEntry.groupBy({
      by: ['status'],
      where: { userId: targetId },
      _sum: { hours: true },
      _count: { _all: true },
    }),
    prisma.hourEntry.findMany({
      where: { userId: targetId },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      take: 10,
      include: { client: { select: { id: true, name: true } } },
    }),
  ]);

  // byMonth — últimos 6 meses
  const monthsMap = new Map<string, { month: string; approved: number; adjustment: number }>();
  for (let i = 5; i >= 0; i--) {
    const key = monthKeyTZ(now.subtract(i, 'month').toDate());
    monthsMap.set(key, { month: key, approved: 0, adjustment: 0 });
  }
  for (const e of sixMonthEntries) {
    const key = monthKeyTZ(e.date);
    const row = monthsMap.get(key);
    if (!row) continue;
    if (e.type === 'ADJUSTMENT') row.adjustment += e.hours;
    else row.approved += e.hours;
  }
  const byMonth = Array.from(monthsMap.values()).map((r) => ({
    month: r.month,
    approved: round2(r.approved),
    adjustment: round2(r.adjustment),
  }));

  // byClient — agregar nomes
  const clientIds = byClientGroup.map((g) => g.clientId).filter((x): x is string => !!x);
  const clients = await prisma.client.findMany({
    where: { id: { in: clientIds } },
    select: { id: true, name: true },
  });
  const clientName = new Map(clients.map((c) => [c.id, c.name]));
  const byClientFull = byClientGroup
    .map((g) => ({
      clientId: g.clientId,
      clientName: g.clientId ? clientName.get(g.clientId) || 'Cliente removido' : 'Sem cliente (ajuste)',
      hours: round2(g._sum.hours || 0),
    }))
    .sort((a, b) => Math.abs(b.hours) - Math.abs(a.hours));
  const top = byClientFull.slice(0, 8);
  const others = byClientFull.slice(8);
  const byClient = others.length
    ? [...top, { clientId: null, clientName: 'Outros', hours: round2(others.reduce((a, c) => a + c.hours, 0)) }]
    : top;

  const byStatus = byStatusGroup.map((g) => ({
    status: g.status,
    count: g._count._all,
    hours: round2(g._sum.hours || 0),
  }));

  const balance = round2(accumulatedAgg._sum.hours || 0);
  const thisMonth = round2(thisMonthAgg._sum.hours || 0);
  const lastMonth = round2(lastMonthAgg._sum.hours || 0);

  res.json({
    user,
    balanceAccumulated: balance,
    hoursThisMonth: thisMonth,
    hoursLastMonth: lastMonth,
    monthDelta: round2(thisMonth - lastMonth),
    approvedHoursTotal: round2(approvedAgg._sum.hours || 0),
    pendingHoursTotal: round2(pendingAgg._sum.hours || 0),
    rejectedHoursTotal: round2(rejectedAgg._sum.hours || 0),
    adjustmentsTotal: round2(adjustmentsAgg._sum.hours || 0),
    negativeAdjustmentsTotal: round2(negativeAdjAgg._sum.hours || 0),
    byMonth,
    byClient,
    byStatus,
    recentEntries: recentEntries.map(serializeEntry),
  });
});

function round2(n: number) {
  return Math.round(n * 100) / 100;
}

function serializeEntry(e: any) {
  return {
    ...e,
    date: formatDateTZ(e.date),
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
    reviewedAt: e.reviewedAt,
  };
}

export default router;
