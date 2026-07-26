import { Request, Response } from 'express';
import { GeocodingService } from '../services/geocoding.service';
import { asyncHandler } from '../middleware/errorHandler';
import { sendSuccess } from '../utils/apiResponse';

export const geocodeAddress = asyncHandler(async (req: Request, res: Response) => {
  const { address } = req.query as { address: string };

  if (!address || address.trim().length < 2) {
    return sendSuccess(res, null);
  }

  const result = await GeocodingService.geocode(address.trim());
  sendSuccess(res, result);
});
