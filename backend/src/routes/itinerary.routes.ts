import { Router } from 'express';
import {
  generateItinerary, getMyItineraries, getItineraryById,
  updateItinerary, deleteItinerary,
} from '../controllers/itinerary.controller';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { generateItinerarySchema } from '../validators/schemas';
import { aiLimiter } from '../middleware/rateLimiter';

import { getPublicItinerary } from '../controllers/itinerary.public.controller';

const router = Router();

// Public route (must come before requireAuth or use a different path)
router.get('/public/:id', getPublicItinerary);

router.use(requireAuth);

router.post('/generate', aiLimiter, validate(generateItinerarySchema), generateItinerary);
router.get('/', getMyItineraries);
router.get('/:id', getItineraryById);
router.put('/:id', updateItinerary);
router.delete('/:id', deleteItinerary);

export default router;
