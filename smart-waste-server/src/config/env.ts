import dotenv from 'dotenv';
import path from 'path';
import { resolveSecret, validateProductionSecrets } from '../utils/envSecrets';

// Resolve from this module so startup finds smart-waste-server/.env even when
// the process is launched from a different working directory.
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV ?? 'development';
const isProduction = nodeEnv === 'production';
const betterAuthSecret = resolveSecret(
  'BETTER_AUTH_SECRET',
  process.env.BETTER_AUTH_SECRET,
  isProduction
);
const jwtSecret = resolveSecret(
  'JWT_SECRET',
  process.env.JWT_SECRET,
  isProduction
);

if (isProduction) validateProductionSecrets(betterAuthSecret, jwtSecret);

function required(name: string, fallback?: string): string {
  const value = process.env[name] ?? fallback;
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const env = {
  port: Number(process.env.PORT ?? 5000),
  nodeEnv,
  isProduction,
  clientUrl: required('CLIENT_URL', isProduction ? undefined : 'http://localhost:3000'),
  apiUrl: required('API_URL', isProduction ? undefined : 'http://localhost:5000'),
  mongodbUri: required('MONGODB_URI', isProduction ? undefined : 'mongodb://127.0.0.1:27017/smart-waste'),
  mongodbDb: process.env.MONGODB_DB,
  betterAuthSecret,
  // Browser-facing origin (client proxy forwards /api/auth/* to this backend).
  betterAuthUrl: required('BETTER_AUTH_URL', isProduction ? undefined : 'http://localhost:3000'),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  googleClientId: process.env.GOOGLE_CLIENT_ID ?? '',
  googleClientSecret: process.env.GOOGLE_CLIENT_SECRET ?? '',
  cloudinaryCloudName: process.env.CLOUDINARY_CLOUD_NAME ?? '',
  cloudinaryApiKey: process.env.CLOUDINARY_API_KEY ?? '',
  cloudinaryApiSecret: process.env.CLOUDINARY_API_SECRET ?? '',
  sslcommerzStoreId: process.env.SSLCOMMERZ_STORE_ID ?? '',
  sslcommerzStorePasswd: process.env.SSLCOMMERZ_STORE_PASSWD ?? '',
  sslcommerzMode: (process.env.SSLCOMMERZ_MODE ?? 'sandbox') as 'sandbox' | 'production',
  geminiApiKey: process.env.GEMINI_API_KEY ?? '',
  geminiModel: process.env.GEMINI_MODEL ?? 'gemini-3.5-flash-lite',
} as const;

if (isProduction) {
  const publicOrigins = [env.clientUrl, env.apiUrl, env.betterAuthUrl].map((value) => new URL(value));
  if (publicOrigins.some((url) => url.protocol !== 'https:' || ['localhost', '127.0.0.1'].includes(url.hostname))) {
    throw new Error('CLIENT_URL, API_URL and BETTER_AUTH_URL must be public HTTPS URLs in production');
  }
  if (publicOrigins[0].origin !== publicOrigins[2].origin) {
    throw new Error('CLIENT_URL and BETTER_AUTH_URL must use the same frontend origin in production');
  }
}

export const integrations = {
  google: Boolean(env.googleClientId && env.googleClientSecret),
  cloudinary: Boolean(env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret),
  sslcommerz: Boolean(env.sslcommerzStoreId && env.sslcommerzStorePasswd),
  gemini: Boolean(env.geminiApiKey),
};
