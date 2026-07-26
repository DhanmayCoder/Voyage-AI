import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { sendSuccess, sendCreated, sendPaginated } from '../utils/apiResponse';

export const submitContact = asyncHandler(async (req: Request, res: Response) => {
  const contact = await prisma.contactMessage.create({ data: req.body });
  sendCreated(res, contact, 'Message sent successfully! We\'ll get back to you soon.');
});

export const getContacts = asyncHandler(async (req: Request, res: Response) => {
  const { page = 1, limit = 20, status } = req.query as any;
  const where: any = {};
  if (status) where.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [contacts, total] = await Promise.all([
    prisma.contactMessage.findMany({
      where, orderBy: { createdAt: 'desc' },
      skip, take: parseInt(limit),
    }),
    prisma.contactMessage.count({ where }),
  ]);

  sendPaginated(res, contacts, total, parseInt(page), parseInt(limit));
});

export const subscribeNewsletter = asyncHandler(async (req: Request, res: Response) => {
  await prisma.newsletter.upsert({
    where: { email: req.body.email },
    create: { email: req.body.email },
    update: { isActive: true, unsubscribedAt: null },
  });
  sendCreated(res, null, 'Subscribed to newsletter successfully!');
});

export const createReview = asyncHandler(async (req: Request, res: Response) => {
  const { packageId, rating, title, comment, images } = req.body;
  const review = await prisma.review.create({
    data: {
      userId: req.user!.id,
      packageId,
      rating,
      title,
      comment,
      images: images ? JSON.stringify(images) : '[]',
    },
    include: {
      user: { select: { name: true, avatar: true } },
    },
  });

  // Update package rating
  const stats = await prisma.review.aggregate({
    where: { packageId: req.body.packageId },
    _avg: { rating: true },
    _count: true,
  });

  await prisma.travelPackage.update({
    where: { id: req.body.packageId },
    data: {
      rating: stats._avg.rating || 0,
      reviewCount: stats._count,
    },
  });

  sendCreated(res, review, 'Review submitted successfully');
});

export const getReviews = asyncHandler(async (req: Request, res: Response) => {
  const { packageId, page = 1, limit = 10 } = req.query as any;
  const where: any = {};
  if (packageId) where.packageId = packageId;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where,
      include: { user: { select: { name: true, avatar: true } } },
      orderBy: { createdAt: 'desc' },
      skip, take: parseInt(limit),
    }),
    prisma.review.count({ where }),
  ]);

  sendPaginated(res, reviews, total, parseInt(page), parseInt(limit));
});
