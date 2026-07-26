import { Router } from 'express';
import { searchFlights } from '../controllers/flight.controller';
import { optionalAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { searchFlightsSchema } from '../validators/schemas';
import { searchLimiter } from '../middleware/rateLimiter';

const router = Router();

router.post('/search', searchLimiter, optionalAuth, validate(searchFlightsSchema), searchFlights);

export default router;
