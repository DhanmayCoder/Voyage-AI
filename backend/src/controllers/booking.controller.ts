import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { asyncHandler, AppError } from '../middleware/errorHandler';
import { sendSuccess, sendCreated, sendPaginated, sendError } from '../utils/apiResponse';

export const createBooking = asyncHandler(async (req: Request, res: Response) => {
  const { packageId, travelers, startDate, endDate, specialRequests, travelerDetails } = req.body;

  // Verify package exists
  const pkg = await prisma.travelPackage.findUnique({ where: { id: packageId } });
  if (!pkg) {
    throw new AppError('Package not found', 404);
  }

  const totalPrice = pkg.price * travelers;

  const booking = await prisma.booking.create({
    data: {
      userId: req.user!.id,
      packageId,
      travelers,
      totalPrice,
      currency: pkg.currency,
      startDate: new Date(startDate),
      endDate: new Date(endDate),
      specialRequests,
      travelerDetails: travelerDetails ? JSON.stringify(travelerDetails) : null,
    },
    include: {
      package: { select: { title: true, destination: true, images: true } },
    },
  });

  sendCreated(res, booking, 'Booking created successfully');
});

export const getMyBookings = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 10, status } = req.query as any;
  
  const where: any = { userId: req.user!.id };
  if (status) where.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: {
        package: { select: { title: true, destination: true, images: true, duration: true } },
        payment: { select: { status: true, paidAt: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: parseInt(limit),
    }),
    prisma.booking.count({ where }),
  ]);

  sendPaginated(res, bookings, total, parseInt(page), parseInt(limit));
});

export const getBookingById = asyncHandler(async (req: Request, res: Response) => {
  const booking = await prisma.booking.findFirst({
    where: { id: req.params.id as string, userId: req.user!.id },
    include: {
      package: true,
      payment: true,
    },
  });

  if (!booking) {
    sendError(res, 'Booking not found', 404);
    return;
  }

  sendSuccess(res, booking);
});

export const cancelBooking = asyncHandler(async (req: Request, res: Response) => {
  const booking = await prisma.booking.findFirst({
    where: { id: req.params.id as string, userId: req.user!.id },
  });

  if (!booking) {
    throw new AppError('Booking not found', 404);
  }

  if (booking.status === 'CANCELLED') {
    throw new AppError('Booking is already cancelled', 400);
  }

  if (booking.status === 'COMPLETED') {
    throw new AppError('Cannot cancel a completed booking', 400);
  }

  const updated = await prisma.booking.update({
    where: { id: req.params.id as string },
    data: {
      status: 'CANCELLED',
      cancelledAt: new Date(),
    },
    include: {
      package: { select: { title: true } },
    },
  });

  sendSuccess(res, updated, 'Booking cancelled successfully');
});

// Admin: Get all bookings
export const getAllBookings = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20, status } = req.query as any;
  
  const where: any = {};
  if (status) where.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: {
        user: { select: { name: true, email: true, avatar: true } },
        package: { select: { title: true, destination: true } },
        payment: { select: { status: true, amount: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: parseInt(limit),
    }),
    prisma.booking.count({ where }),
  ]);

  sendPaginated(res, bookings, total, parseInt(page), parseInt(limit));
});
