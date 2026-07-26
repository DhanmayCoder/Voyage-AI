import { Router } from 'express';
import { getCurrentWeather, getForecast } from '../controllers/weather.controller';
import { searchLimiter } from '../middleware/rateLimiter';

const router = Router();

router.get('/current/:city', searchLimiter, getCurrentWeather);
router.get('/forecast/:city', searchLimiter, getForecast);

export default router;
