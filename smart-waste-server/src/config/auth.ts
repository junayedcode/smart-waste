import type { BetterAuthOptions } from 'better-auth';
import { getDb } from './db';
import { env, integrations } from './env';

type BetterAuthModule = typeof import('better-auth');
type MongoAdapterModule = typeof import('better-auth/adapters/mongodb');
type AuthInstance = ReturnType<BetterAuthModule['betterAuth']>;

// TypeScript emits CommonJS for the Express server. Keep native import() at
// runtime so Node can load Better Auth's ESM-only packages on Vercel.
const importEsm = new Function('specifier', 'return import(specifier)') as <T>(specifier: string) => Promise<T>;
let instance: AuthInstance | null = null;
let instancePromise: Promise<AuthInstance> | null = null;

/**
 * Created lazily so the MongoDB client is connected before Better Auth queries run.
 */
export async function getAuth(): Promise<AuthInstance> {
  if (instance) return instance;
  if (!instancePromise) {
    instancePromise = Promise.all([
      importEsm<BetterAuthModule>('better-auth'),
      importEsm<MongoAdapterModule>('better-auth/adapters/mongodb'),
    ]).then(([{ betterAuth }, { mongodbAdapter }]) => {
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
            // input: false guarantees public sign-up and update-user cannot change role/isActive.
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
    }).catch((error: unknown) => {
      instancePromise = null;
      throw error;
    });
  }
  return instancePromise;
}
