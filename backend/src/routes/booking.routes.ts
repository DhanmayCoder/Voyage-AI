import { Router } from 'express';
import {
  createBooking, getMyBookings, getBookingById, cancelBooking, getAllBookings,
} from '../controllers/booking.controller';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createBookingSchema } from '../validators/schemas';

const router = Router();

router.use(requireAuth);

router.post('/', validate(createBookingSchema), createBooking);
router.get('/my-bookings', getMyBookings);
router.get('/all', requireAdmin, getAllBookings);
router.get('/:id', getBookingById);
router.put('/:id/cancel', cancelBooking);

export default router;
