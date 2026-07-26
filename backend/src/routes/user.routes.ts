import { Router } from 'express';
import { getProfile, updateProfile, getSavedPlaces, savePlace, deleteSavedPlace } from '../controllers/user.controller';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { updateProfileSchema, savePlaceSchema } from '../validators/schemas';

const router = Router();

router.use(requireAuth);

router.get('/profile', getProfile);
router.put('/profile', validate(updateProfileSchema), updateProfile);
router.get('/saved-places', getSavedPlaces);
router.post('/saved-places', validate(savePlaceSchema), savePlace);
router.delete('/saved-places/:id', deleteSavedPlace);

export default router;
