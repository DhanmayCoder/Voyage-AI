import { Router } from 'express';
import { getDashboard, getAdminUsers, updateUserRole } from '../controllers/admin.controller';
import { getAllBookings } from '../controllers/booking.controller';
import { getContacts } from '../controllers/general.controller';
import { requireAuth, requireAdmin } from '../middleware/auth';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/dashboard', getDashboard);
router.get('/users', getAdminUsers);
router.put('/users/:id/role', updateUserRole);
router.get('/bookings', getAllBookings);
router.get('/contacts', getContacts);

export default router;
