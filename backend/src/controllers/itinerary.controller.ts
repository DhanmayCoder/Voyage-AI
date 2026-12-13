import { Request, Response } from 'express';
import prisma from '../config/prisma';
import { AIService } from '../services/ai.service';
import { asyncHandler } from '../middleware/errorHandler';
import { sendSuccess, sendCreated, sendError } from '../utils/apiResponse';

export const generateItinerary = asyncHandler(async (req: Request, res: Response) => {
  const itineraryData = await AIService.generateItinerary(req.body);

  // Save to database
  const itinerary = await prisma.itinerary.create({
    data: {
      userId: req.user!.id,
      title: itineraryData.title,
      destination: req.body.destination,
      country: req.body.country,
      duration: req.body.duration,
      budget: req.body.budget,
      currency: req.body.currency || 'INR',
      interests: JSON.stringify(req.body.interests),
      travelStyle: req.body.travelStyle,
      startDate: req.body.startDate ? new Date(req.body.startDate) : null,
      endDate: req.body.startDate
        ? new Date(new Date(req.body.startDate).getTime() + req.body.duration * 24 * 60 * 60 * 1000)
        : null,
      days: JSON.stringify(itineraryData.days),
      totalCost: itineraryData.totalEstimatedCost,
      aiGenerated: true,
    },
  });

  sendCreated(res, {
    itinerary,
    meta: {
      bestTimeToVisit: itineraryData.bestTimeToVisit,
      packingList: itineraryData.packingList,
      travelTips: itineraryData.travelTips,
      localCustoms: itineraryData.localCustoms,
    },
  }, 'Itinerary generated successfully');
});

export const getMyItineraries = asyncHandler(async (req: Request, res: Response) => {
  const itineraries = await prisma.itinerary.findMany({
    where: { userId: req.user!.id },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true, title: true, destination: true, country: true,
      duration: true, budget: true, currency: true, interests: true,
      travelStyle: true, startDate: true, totalCost: true,
      aiGenerated: true, isPublic: true, createdAt: true,
    },
  });
  sendSuccess(res, itineraries);
});

export const getItineraryById = asyncHandler(async (req: Request, res: Response) => {
  const itinerary = await prisma.itinerary.findFirst({
    where: {
      id: req.params.id as string,
      OR: [
        { userId: req.user!.id },
        { isPublic: true },
      ],
    },
  });

  if (!itinerary) {
    sendError(res, 'Itinerary not found', 404);
    return;
  }

  sendSuccess(res, itinerary);
});

export const updateItinerary = asyncHandler(async (req: Request, res: Response) => {
  const itinerary = await prisma.itinerary.updateMany({
    where: { id: req.params.id as string, userId: req.user!.id },
    data: req.body,
  });

  if (itinerary.count === 0) {
    sendError(res, 'Itinerary not found', 404);
    return;
  }

  const updated = await prisma.itinerary.findUnique({ where: { id: req.params.id as string } });
  sendSuccess(res, updated, 'Itinerary updated');
});

export const deleteItinerary = asyncHandler(async (req: Request, res: Response) => {
  const result = await prisma.itinerary.deleteMany({
    where: { id: req.params.id as string, userId: req.user!.id },
  });

  if (result.count === 0) {
    sendError(res, 'Itinerary not found', 404);
    return;
  }

  sendSuccess(res, null, 'Itinerary deleted');
});
