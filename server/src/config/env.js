import crypto from 'node:crypto';
import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const WEAK_SECRETS = new Set([
  'change-me',
  'change-me-in-prod',
  'secret',
  'password',
  'jwt-secret',
]);

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5050),
  MONGO_URI: z
    .string()
    .min(1, 'MONGO_URI is required')
    .default('mongodb://127.0.0.1:27017/nexora_erp_demo'),
  JWT_SECRET: z.string().optional(),
  JWT_EXPIRES: z.string().min(1).default('4h'),
  CLIENT_ORIGIN: z.string().min(1).default('http://localhost:5174'),
  ENABLE_DEMO_LOGIN: z
    .enum(['true', 'false'])
    .default('true')
    .transform((v) => v === 'true'),
  USE_EPHEMERAL_DB: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
});

/**
 * Parse and validate an environment dictionary. Fails fast in production when
 * JWT_SECRET is missing, weak, or default. In development/test, generates an
 * ephemeral CSPRNG secret when JWT_SECRET is omitted instead of using a static
 * hardcoded fallback string.
 * @param {Record<string, string | undefined>} rawEnv
 */
export function parseEnv(rawEnv = process.env) {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `${i.path.join('.') || 'env'}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${issues}`);
  }

  const data = parsed.data;
  const rawSecret = (data.JWT_SECRET || '').trim();

  if (data.NODE_ENV === 'production') {
    if (
      rawSecret.length < 32 ||
      WEAK_SECRETS.has(rawSecret.toLowerCase()) ||
      rawSecret.startsWith('dev-only-')
    ) {
      throw new Error(
        'Production JWT_SECRET must be explicitly provided and at least 32 non-default characters.',
      );
    }
  } else if (rawSecret.length > 0 && rawSecret.length < 16) {
    throw new Error('Invalid environment configuration: JWT_SECRET must be at least 16 characters');
  }

  const resolvedJwtSecret = rawSecret || crypto.randomBytes(48).toString('hex');

  return Object.freeze({
    nodeEnv: data.NODE_ENV,
    isProd: data.NODE_ENV === 'production',
    isTest: data.NODE_ENV === 'test',
    port: data.PORT,
    mongoUri: data.MONGO_URI,
    jwtSecret: resolvedJwtSecret,
    jwtExpires: data.JWT_EXPIRES,
    clientOrigin: data.CLIENT_ORIGIN,
    // Demo login is strictly prohibited in production regardless of env flag
    enableDemoLogin: data.NODE_ENV === 'production' ? false : data.ENABLE_DEMO_LOGIN,
    useEphemeralDb: data.USE_EPHEMERAL_DB,
  });
}

export const config = parseEnv(process.env);
export default config;
