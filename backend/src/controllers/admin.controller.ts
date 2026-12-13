import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { sendSuccess, sendPaginated } from '../utils/apiResponse';

export const getDashboard = asyncHandler(async (_req: Request, res: Response) => {
  const [
    totalUsers, totalBookings, totalRevenue, totalPackages,
    recentBookings, bookingsByStatus
  ] = await Promise.all([
    prisma.user.count(),
    prisma.booking.count(),
    prisma.payment.aggregate({ where: { status: 'CAPTURED' }, _sum: { amount: true } }),
    prisma.travelPackage.count({ where: { isActive: true } }),
    prisma.booking.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { name: true, email: true } },
        package: { select: { title: true } },
      },
    }),
    prisma.booking.groupBy({ by: ['status'], _count: true }),
  ]);

  // Monthly revenue — use Prisma query instead of raw SQL for SQLite compatibility
  let monthlyRevenue: any[] = [];
  try {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    
    const payments = await prisma.payment.findMany({
      where: {
        status: 'CAPTURED',
        paidAt: { gte: sixMonthsAgo },
      },
      select: {
        amount: true,
        paidAt: true,
      },
    });

    // Group by month in application code
    const monthlyMap = new Map<string, { revenue: number; count: number }>();
    for (const p of payments) {
      if (p.paidAt) {
        const month = p.paidAt.toISOString().slice(0, 7); // YYYY-MM
        const existing = monthlyMap.get(month) || { revenue: 0, count: 0 };
        existing.revenue += p.amount;
        existing.count += 1;
        monthlyMap.set(month, existing);
      }
    }

    monthlyRevenue = Array.from(monthlyMap.entries())
      .map(([month, data]) => ({ month, ...data }))
      .sort((a, b) => b.month.localeCompare(a.month));
  } catch (err) {
    console.warn('Monthly revenue calculation skipped:', err);
  }

  sendSuccess(res, {
    stats: {
      totalUsers,
      totalBookings,
      totalRevenue: totalRevenue._sum.amount || 0,
      totalPackages,
    },
    recentBookings,
    bookingsByStatus,
    monthlyRevenue,
  });
});

export const getAdminUsers = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20, search } = req.query as any;
  
  const where: any = {};
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { email: { contains: search } },
    ];
  }

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true, name: true, email: true, avatar: true, role: true,
        isVerified: true, createdAt: true, lastLoginAt: true,
        _count: { select: { bookings: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip, take: parseInt(limit),
    }),
    prisma.user.count({ where }),
  ]);

  sendPaginated(res, users, total, parseInt(page), parseInt(limit));
});

export const updateUserRole = asyncHandler(async (req: Request, res: Response) => {
  const user = await prisma.user.update({
    where: { id: req.params.id as string },
    data: { role: req.body.role },
    select: { id: true, name: true, email: true, role: true },
  });
  sendSuccess(res, user, 'User role updated');
});
