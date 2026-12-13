import { Request, Response } from 'express';
import { PlacesService } from '../services/places.service';
import { asyncHandler } from '../middleware/errorHandler';
import { sendSuccess } from '../utils/apiResponse';

export const searchPlaces = asyncHandler(async (req: Request, res: Response) => {
  const { query, type } = req.query as { query: string; type?: string };
  const results = await PlacesService.textSearch(query, type);
  sendSuccess(res, results);
});

export const getNearbyPlaces = asyncHandler(async (req: Request, res: Response) => {
  const { lat, lng, type, radius } = req.query as any;
  const results = await PlacesService.searchNearby(
    parseFloat(lat),
    parseFloat(lng),
    type || 'tourist_attraction',
    radius ? parseInt(radius) : 5000
  );
  sendSuccess(res, results);
});

export const getPlaceDetails = asyncHandler(async (req: Request, res: Response) => {
  const details = await PlacesService.getPlaceDetails(req.params.placeId as string);
  sendSuccess(res, details);
});
