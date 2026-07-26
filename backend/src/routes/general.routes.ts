import { Router } from 'express';
import { submitContact, subscribeNewsletter, createReview, getReviews } from '../controllers/general.controller';
import { requireAuth, optionalAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { contactSchema, newsletterSchema, createReviewSchema } from '../validators/schemas';

const router = Router();

// Public
router.post('/contact', validate(contactSchema), submitContact);
router.post('/newsletter', validate(newsletterSchema), subscribeNewsletter);
router.get('/reviews', getReviews);

// Protected
router.post('/reviews', requireAuth, validate(createReviewSchema), createReview);

export default router;
