import { Router } from 'express';
import {
  getPackages, getPackageBySlug, getPackageById, getFeaturedPackages,
  createPackage, updatePackage, deletePackage,
} from '../controllers/package.controller';
import { requireAuth, requireAdmin } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createPackageSchema, updatePackageSchema } from '../validators/schemas';

const router = Router();

router.get('/', getPackages);
router.get('/featured', getFeaturedPackages);
router.get('/slug/:slug', getPackageBySlug);
router.get('/:id', getPackageById);

// Admin only
router.post('/', requireAuth, requireAdmin, validate(createPackageSchema), createPackage);
router.put('/:id', requireAuth, requireAdmin, validate(updatePackageSchema), updatePackage);
router.delete('/:id', requireAuth, requireAdmin, deletePackage);

export default router;
