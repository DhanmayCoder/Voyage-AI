import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { sendSuccess } from '../utils/apiResponse';

export const getPublicItinerary = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id as string;

  const itinerary = await prisma.itinerary.findUnique({
    where: { id },
    include: {
      user: {
        select: { name: true, avatar: true }
      }
    }
  });

  if (!itinerary) {
    return res.status(404).json({ success: false, message: 'Itinerary not found' });
  }

  sendSuccess(res, itinerary);
});
