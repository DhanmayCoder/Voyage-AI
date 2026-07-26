import { Router } from 'express';
import passport from 'passport';
import { register, login, getMe, googleCallback, logout } from '../controllers/auth.controller';
import { requireAuth } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { registerSchema, loginSchema } from '../validators/schemas';
import { authLimiter } from '../middleware/rateLimiter';
import { env } from '../config/env';

const router = Router();

router.post('/register', authLimiter, validate(registerSchema), register);
router.post('/login', authLimiter, validate(loginSchema), login);
router.get('/me', requireAuth, getMe);
router.post('/logout', requireAuth, logout);

// Google OAuth — guarded: only enable routes if credentials are configured
const isGoogleOAuthConfigured = !!(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);

// Status endpoint so the frontend can check if Google OAuth is available
router.get('/google/status', (_req, res) => {
  res.json({ success: true, data: { enabled: isGoogleOAuthConfigured } });
});

if (isGoogleOAuthConfigured) {
  router.get('/google', passport.authenticate('google', { scope: ['profile', 'email'] }));
  router.get('/google/callback',
    passport.authenticate('google', { failureRedirect: '/auth/login', session: false }),
    googleCallback
  );
} else {
  // Provide clear error messages if someone hits these routes without configuration
  router.get('/google', (_req, res) => {
    res.status(503).json({
      success: false,
      message: 'Google OAuth is not configured. Please add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to your .env file.',
    });
  });
  router.get('/google/callback', (_req, res) => {
    res.status(503).json({
      success: false,
      message: 'Google OAuth is not configured.',
    });
  });
}

export default router;
