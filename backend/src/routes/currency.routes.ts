import { Router } from 'express';
import { getRates, convertCurrency } from '../controllers/currency.controller';

const router = Router();

router.get('/rates', getRates);
router.get('/convert', convertCurrency);

export default router;
