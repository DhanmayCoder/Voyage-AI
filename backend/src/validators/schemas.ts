import { z } from 'zod';

export const registerSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
  phone: z.string().max(20).optional(),
  bio: z.string().max(500).optional(),
  preferences: z.object({
    interests: z.array(z.string()).optional(),
    budget: z.string().optional(),
    travelStyle: z.string().optional(),
  }).optional(),
});

export const createPackageSchema = z.object({
  title: z.string().min(3).max(200),
  destination: z.string().min(2).max(200),
  country: z.string().min(2).max(100),
  description: z.string().min(20),
  shortDesc: z.string().max(300).optional(),
  price: z.number().positive(),
  originalPrice: z.number().positive().optional(),
  currency: z.string().default('INR'),
  duration: z.number().int().positive(),
  maxGroupSize: z.number().int().positive().default(20),
  difficulty: z.enum(['easy', 'moderate', 'challenging']).optional(),
  category: z.enum([
    'ADVENTURE', 'BEACH', 'CULTURAL', 'WILDLIFE', 'MOUNTAIN',
    'CITY', 'CRUISE', 'HONEYMOON', 'FAMILY', 'LUXURY', 'BUDGET', 'SPIRITUAL'
  ]),
  region: z.enum([
    'ASIA', 'EUROPE', 'NORTH_AMERICA', 'SOUTH_AMERICA',
    'AFRICA', 'OCEANIA', 'MIDDLE_EAST', 'CARIBBEAN'
  ]),
  images: z.array(z.string().url()).min(1),
  highlights: z.array(z.string()),
  includes: z.array(z.string()),
  excludes: z.array(z.string()),
  itinerary: z.array(z.object({
    day: z.number().int().positive(),
    title: z.string(),
    description: z.string(),
    activities: z.array(z.string()),
  })),
  coordinates: z.object({
    lat: z.number(),
    lng: z.number(),
  }).optional(),
  isFeatured: z.boolean().default(false),
});

export const updatePackageSchema = createPackageSchema.partial();

export const createBookingSchema = z.object({
  packageId: z.string().cuid(),
  travelers: z.number().int().positive().default(1),
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  specialRequests: z.string().max(1000).optional(),
  travelerDetails: z.array(z.object({
    name: z.string(),
    age: z.number().int().positive(),
    gender: z.string().optional(),
  })).optional(),
});

export const generateItinerarySchema = z.object({
  destination: z.string().min(2).max(200),
  country: z.string().max(100).optional(),
  duration: z.number().int().min(1).max(30),
  budget: z.number().positive().optional(),
  currency: z.string().default('INR'),
  interests: z.array(z.string()).min(1),
  travelStyle: z.enum(['solo', 'couple', 'family', 'friends']).optional(),
  startDate: z.string().optional(),
});

export const searchFlightsSchema = z.object({
  origin: z.string().length(3, 'IATA code must be 3 characters'),
  destination: z.string().length(3, 'IATA code must be 3 characters'),
  departDate: z.string(),
  returnDate: z.string().optional(),
  adults: z.number().int().min(1).max(9).default(1),
  children: z.number().int().min(0).max(8).default(0),
  travelClass: z.enum(['ECONOMY', 'PREMIUM_ECONOMY', 'BUSINESS', 'FIRST']).default('ECONOMY'),
});

export const createReviewSchema = z.object({
  packageId: z.string().cuid(),
  rating: z.number().int().min(1).max(5),
  title: z.string().max(200).optional(),
  comment: z.string().min(10).max(2000),
});

export const contactSchema = z.object({
  name: z.string().min(2).max(100),
  email: z.string().email(),
  subject: z.string().min(3).max(200),
  message: z.string().min(10).max(5000),
});

export const newsletterSchema = z.object({
  email: z.string().email(),
});

export const savePlaceSchema = z.object({
  placeId: z.string(),
  name: z.string(),
  type: z.enum(['hotel', 'restaurant', 'attraction', 'destination']),
  address: z.string().optional(),
  rating: z.number().optional(),
  photo: z.string().optional(),
  coordinates: z.object({
    lat: z.number(),
    lng: z.number(),
  }).optional(),
  metadata: z.record(z.any()).optional(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(12),
  sort: z.string().optional(),
  order: z.enum(['asc', 'desc']).default('desc'),
  search: z.string().optional(),
  category: z.string().optional(),
  region: z.string().optional(),
  minPrice: z.coerce.number().optional(),
  maxPrice: z.coerce.number().optional(),
});

export const createPaymentSchema = z.object({
  bookingId: z.string().min(1),
  // amount is optional — backend will derive it from the booking's totalPrice
  amount: z.number().positive().optional(),
  currency: z.string().default('INR'),
});

export const verifyPaymentSchema = z.object({
  // Accept both Razorpay's native snake_case format and our camelCase format
  razorpayOrderId: z.string().optional(),
  razorpay_order_id: z.string().optional(),
  razorpayPaymentId: z.string().optional(),
  razorpay_payment_id: z.string().optional(),
  razorpaySignature: z.string().optional(),
  razorpay_signature: z.string().optional(),
  bookingId: z.string().optional(),
}).refine(
  (d) => !!(d.razorpayOrderId || d.razorpay_order_id),
  { message: 'razorpay order id is required' }
).refine(
  (d) => !!(d.razorpayPaymentId || d.razorpay_payment_id),
  { message: 'razorpay payment id is required' }
).refine(
  (d) => !!(d.razorpaySignature || d.razorpay_signature),
  { message: 'razorpay signature is required' }
);
