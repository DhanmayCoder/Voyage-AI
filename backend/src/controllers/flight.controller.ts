import { Request, Response } from 'express';
import { AmadeusService } from '../services/amadeus.service';
import prisma from '../config/prisma';
import { asyncHandler } from '../middleware/errorHandler';
import { sendSuccess } from '../utils/apiResponse';

export const searchFlights = asyncHandler(async (req: Request, res: Response) => {
  const results = await AmadeusService.searchFlights(req.body);

  // Save search to database (optional, for analytics)
  if (req.user) {
    await prisma.flightSearch.create({
      data: {
        userId: req.user.id,
        origin: req.body.origin,
        destination: req.body.destination,
        departDate: new Date(req.body.departDate),
        returnDate: req.body.returnDate ? new Date(req.body.returnDate) : null,
        adults: req.body.adults || 1,
        children: req.body.children || 0,
        travelClass: req.body.travelClass || 'ECONOMY',
        results: JSON.stringify(results),
        resultCount: results.length,
      },
    }).catch(() => {}); // Don't fail if save fails
  }

  sendSuccess(res, results, `Found ${results.length} flight offers`);
});
