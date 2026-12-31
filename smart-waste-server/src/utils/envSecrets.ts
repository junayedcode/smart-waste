const PLACEHOLDER_VALUES = new Set([
  'replace-with-a-32-char-random-secret',
  'replace-with-another-32-char-random-secret',
  'dev-only-insecure-secret-change-me-32char',
  'dev-only-insecure-jwt-secret-change-me',
]);

export function resolveSecret(name: string, value: string | undefined, isProduction: boolean) {
  const secret = value?.trim();
  if (!secret) throw new Error(`Missing required environment variable: ${name}`);

  if (isProduction && (secret.length < 32 || PLACEHOLDER_VALUES.has(secret.toLowerCase()))) {
    throw new Error(`${name} must be a non-placeholder secret with at least 32 characters in production`);
  }
  return secret;
}

export function validateProductionSecrets(betterAuthSecret: string, jwtSecret: string) {
  if (betterAuthSecret === jwtSecret) {
    throw new Error('BETTER_AUTH_SECRET and JWT_SECRET must be different in production');
  }
}
