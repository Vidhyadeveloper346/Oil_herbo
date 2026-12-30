import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

// Ephemeral CSPRNG fallback keeps JWT signing functional in dev without hardcoding secrets.
const EPHEMERAL_JWT_SECRET = crypto.randomBytes(32).toString('hex');

export const ENV = {
  PORT: Number(process.env.PORT || 3000),
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: (process.env.MONGODB_URI || '').trim(),
  JWT_SECRET: (process.env.JWT_SECRET || '').trim() || EPHEMERAL_JWT_SECRET,
  ADMIN_INITIAL_EMAIL: (process.env.ADMIN_INITIAL_EMAIL || '').trim().toLowerCase(),
  ADMIN_INITIAL_PASSWORD: process.env.ADMIN_INITIAL_PASSWORD || '',
  DATA_GOV_IN_API_KEY: (process.env.DATA_GOV_IN_API_KEY || '').trim(),
  DATA_GOV_IN_RESOURCE_ID: (process.env.DATA_GOV_IN_RESOURCE_ID || '9ef84268-d588-465a-a308-a864a43d0070').trim(),
  RAZORPAY_KEY_ID: (process.env.RAZORPAY_KEY_ID || '').trim(),
  RAZORPAY_KEY_SECRET: (process.env.RAZORPAY_KEY_SECRET || '').trim(),
  RAZORPAY_MODE: (process.env.RAZORPAY_MODE || 'test').trim(),
  DELIVERY_CHARGE_INR: Math.max(0, Number(process.env.DELIVERY_CHARGE_INR ?? 60)),
  FREE_DELIVERY_THRESHOLD_INR: Math.max(0, Number(process.env.FREE_DELIVERY_THRESHOLD_INR ?? 1200)),
  APP_URL: (process.env.APP_URL || '').trim(),
};

export function isRazorpayConfigured(): boolean {
  return Boolean(ENV.RAZORPAY_KEY_ID && ENV.RAZORPAY_KEY_SECRET);
}

export function isMarketApiConfigured(): boolean {
  return Boolean(ENV.DATA_GOV_IN_API_KEY);
}
