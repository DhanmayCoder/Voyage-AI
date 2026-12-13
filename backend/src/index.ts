import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import morgan from 'morgan';
import passport from 'passport';

import { env } from './config/env';
import { configurePassport } from './config/passport';
import { apiLimiter } from './middleware/rateLimiter';
import { errorHandler } from './middleware/errorHandler';

// Route imports
import authRoutes from './routes/auth.routes';
import userRoutes from './routes/user.routes';
import packageRoutes from './routes/package.routes';
import bookingRoutes from './routes/booking.routes';
import itineraryRoutes from './routes/itinerary.routes';
import flightRoutes from './routes/flight.routes';
import placesRoutes from './routes/places.routes';
import weatherRoutes from './routes/weather.routes';
import paymentRoutes from './routes/payment.routes';
import adminRoutes from './routes/admin.routes';
import generalRoutes from './routes/general.routes';
import chatRoutes from './routes/chat.routes';
import currencyRoutes from './routes/currency.routes';
import geocodingRoutes from './routes/geocoding.routes';

const app = express();

// Trust Vercel / reverse proxy headers (required for express-rate-limit)
app.set('trust proxy', 1);

const allowedOrigins = new Set(
  [
    env.FRONTEND_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '',
    process.env.VERCEL_BRANCH_URL ? `https://${process.env.VERCEL_BRANCH_URL}` : '',
    process.env.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : '',
    'http://localhost:3000',
  ].filter(Boolean)
);

// ── Security & Parsing Middleware ───────────────────────
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(cors({
  origin: (origin, callback) => {
    if (
      !origin ||
      allowedOrigins.has(origin) ||
      (process.env.VERCEL && origin.endsWith('.vercel.app'))
    ) {
      callback(null, true);
    } else {
      callback(new Error(`Origin ${origin} not allowed by CORS`));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));
app.use(compression());
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ── Passport ────────────────────────────────────────────
app.use(passport.initialize());
configurePassport();

// ── Rate Limiting ───────────────────────────────────────
app.use('/api', apiLimiter);

// ── API Routes ──────────────────────────────────────────
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/packages', packageRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/itineraries', itineraryRoutes);
app.use('/api/flights', flightRoutes);
app.use('/api/places', placesRoutes);
app.use('/api/weather', weatherRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/currency', currencyRoutes);
app.use('/api/geocode', geocodingRoutes);
app.use('/api', generalRoutes);

// ── Health Check ────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    message: 'VoyageAI API is running',
    environment: env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// ── 404 Handler ─────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({
    success: false,
    message: 'Endpoint not found',
  });
});

// ── Global Error Handler ────────────────────────────────
app.use(errorHandler);

// ── Start Server (skipped on Vercel serverless) ─────────
if (!process.env.VERCEL) {
  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`
  ╔══════════════════════════════════════════════╗
  ║                                              ║
  ║   🌍 VoyageAI API Server                     ║
  ║   ─────────────────────────────               ║
  ║   Port:        ${env.PORT}                         ║
  ║   Environment: ${env.NODE_ENV.padEnd(25)}║
  ║   Frontend:    ${env.FRONTEND_URL.padEnd(25)}║
  ║                                              ║
  ╚══════════════════════════════════════════════╝
  `);
  });
}

export default app;
