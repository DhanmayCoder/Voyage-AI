import { Router } from 'express';
import { geocodeAddress } from '../controllers/geocoding.controller';
import { searchLimiter } from '../middleware/rateLimiter';

const router = Router();

router.get('/', searchLimiter, geocodeAddress);

export default router;
