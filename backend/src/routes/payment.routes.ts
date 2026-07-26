import { Router } from 'express';
import { createOrder, verifyPayment, getPaymentStatus } from '../controllers/payment.controller';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createPaymentSchema, verifyPaymentSchema } from '../validators/schemas';

const router = Router();

router.use(requireAuth);

router.post('/create-order', validate(createPaymentSchema), createOrder);
router.post('/verify', validate(verifyPaymentSchema), verifyPayment);
router.get('/status/:id', getPaymentStatus);

export default router;
