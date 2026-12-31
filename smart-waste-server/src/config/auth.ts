import { betterAuth, type BetterAuthOptions } from 'better-auth';
import { mongodbAdapter } from 'better-auth/adapters/mongodb';
import { getDb } from './db';
import { env, integrations } from './env';

let instance: ReturnType<typeof betterAuth> | null = null;

/**
 * Created lazily so the MongoDB client is connected before Better Auth queries run.
 */
export function getAuth() {
  if (instance) return instance;

  const options: BetterAuthOptions = {
    appName: 'Smart Waste Collection & Recycling Platform',
    database: mongodbAdapter(getDb()),
    secret: env.betterAuthSecret,
    baseURL: env.betterAuthUrl,
    basePath: '/api/auth',
    // Browser auth and Google OAuth callbacks use the frontend origin; API_URL is the backend origin.
    trustedOrigins: [new URL(env.clientUrl).origin],
    emailAndPassword: {
      enabled: true,
      autoSignIn: true,
      minPasswordLength: 8,
      maxPasswordLength: 128,
    },
    ...(integrations.google
      ? {
          socialProviders: {
            google: {
              clientId: env.googleClientId,
              clientSecret: env.googleClientSecret,
            },
          },
        }
      : {}),
    user: {
      additionalFields: {
        // input: false guarantees public sign-up and update-user can never set or change role/isActive.
        role: { type: 'string', defaultValue: 'customer', input: false, required: true },
        isActive: { type: 'boolean', defaultValue: true, input: false, required: true },
        phone: { type: 'string', required: false },
      },
    },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      cookieCache: { enabled: false },
    },
    advanced: {
      defaultCookieAttributes: {
        httpOnly: true,
        sameSite: 'lax',
        secure: env.isProduction,
        path: '/',
      },
    },
  };

  instance = betterAuth(options);
  return instance;
}
