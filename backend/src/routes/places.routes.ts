import { Router } from 'express';
import { searchPlaces, getNearbyPlaces, getPlaceDetails } from '../controllers/places.controller';
import { searchLimiter } from '../middleware/rateLimiter';

const router = Router();

router.get('/search', searchLimiter, searchPlaces);
router.get('/nearby', searchLimiter, getNearbyPlaces);
router.get('/details/:placeId', getPlaceDetails);

export default router;
