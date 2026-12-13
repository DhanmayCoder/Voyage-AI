import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { sendSuccess, sendError } from '../utils/apiResponse';

export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: {
      id: true, email: true, name: true, avatar: true,
      phone: true, bio: true, role: true, preferences: true,
      isVerified: true, createdAt: true, lastLoginAt: true,
      _count: { select: { bookings: true, itineraries: true, reviews: true, savedPlaces: true } },
    },
  });
  sendSuccess(res, user);
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await prisma.user.update({
    where: { id: req.user!.id },
    data: req.body,
    select: {
      id: true, email: true, name: true, avatar: true,
      phone: true, bio: true, preferences: true,
    },
  });
  sendSuccess(res, user, 'Profile updated successfully');
});

export const getSavedPlaces = asyncHandler(async (req: Request, res: Response) => {
  const places = await prisma.savedPlace.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
  });
  sendSuccess(res, places);
});

export const savePlace = asyncHandler(async (req: Request, res: Response) => {
  const existing = await prisma.savedPlace.findUnique({
    where: {
      userId_placeId: {
        userId: req.user!.id,
        placeId: req.body.placeId,
      },
    },
  });

  if (existing) {
    // Unsave if already saved
    await prisma.savedPlace.delete({ where: { id: existing.id } });
    sendSuccess(res, { saved: false }, 'Place removed from saved');
    return;
  }

  const { placeId, name, type, address, rating, photo, coordinates, metadata } = req.body;
  const place = await prisma.savedPlace.create({
    data: {
      userId: req.user!.id,
      placeId,
      name,
      type,
      address,
      rating,
      photo,
      coordinates: coordinates ? JSON.stringify(coordinates) : null,
      metadata: metadata ? JSON.stringify(metadata) : null,
    },
  });
  sendSuccess(res, { saved: true, place }, 'Place saved successfully');
});

export const deleteSavedPlace = asyncHandler(async (req: Request, res: Response) => {
  const place = await prisma.savedPlace.findFirst({
    where: { id: req.params.id as string, userId: req.user!.id },
  });
  
  if (!place) {
    sendError(res, 'Saved place not found', 404);
    return;
  }

  await prisma.savedPlace.delete({ where: { id: req.params.id as string } });
  sendSuccess(res, null, 'Place removed from saved');
});
