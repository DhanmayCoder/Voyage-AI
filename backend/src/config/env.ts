import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'path';

import fs from 'fs';

// Load .env from project root in local environments
if (!process.env.VERCEL) {
  const candidates = [
    path.resolve(__dirname, '../../.env'),
    path.resolve(__dirname, '../../../.env'),
  ];
  const envPath = candidates.find((p) => fs.existsSync(p));
  if (envPath) {
    dotenv.config({ path: envPath });
  }
}

const defaultFrontendUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL
  ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
  : process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : 'http://localhost:3000';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(4000),
  FRONTEND_URL: z.string().default(defaultFrontendUrl),
  
  // Database (supports pooled Vercel Marketplace Postgres env vars)
  DATABASE_URL: z.string().default(
    process.env.DATABASE_URL_POOLED ||
    process.env.POSTGRES_PRISMA_URL ||
    'postgresql://voyageai:voyageai_dev_2024@localhost:5432/voyageai?schema=public'
  ),
  
  // JWT
  JWT_SECRET: z.string().min(10),
  JWT_EXPIRES_IN: z.string().default('7d'),
  JWT_REFRESH_SECRET: z.string().optional(),
  JWT_REFRESH_EXPIRES_IN: z.string().default('30d'),
  
  // Google OAuth (optional)
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  GOOGLE_CLIENT_SECRET: z.string().optional().default(''),
  GOOGLE_CALLBACK_URL: z.string().optional().default(`${defaultFrontendUrl}/api/auth/google/callback`),
  
  // OpenAI (optional)
  OPENAI_API_KEY: z.string().optional().default(''),
  OPENAI_MODEL: z.string().optional().default('gpt-4o-mini'),
  
  // Google Gemini (optional — free tier available)
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().optional().default('gemini-3.1-flash-lite'),
  
  // Sky Scrapper via RapidAPI (replaces Duffel flight search)
  // Sign up free: https://rapidapi.com/DataCrawler/api/sky-scrapper
  RAPIDAPI_KEY: z.string().optional().default(''),
  
  // Google Places (optional)
  GOOGLE_PLACES_API_KEY: z.string().optional().default(''),
  
  // OpenWeather (optional)
  OPENWEATHER_API_KEY: z.string().optional().default(''),
  
  // Razorpay (optional)
  RAZORPAY_KEY_ID: z.string().optional().default(''),
  RAZORPAY_KEY_SECRET: z.string().optional().default(''),
  
  // Upload
  MAX_FILE_SIZE: z.coerce.number().default(5242880),
  UPLOAD_DIR: z.string().default('./uploads'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:');
  console.error(parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
export type Env = z.infer<typeof envSchema>;
