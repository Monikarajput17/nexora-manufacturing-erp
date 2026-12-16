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
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET must be at least 16 characters')
    .default('dev-only-nexora-erp-demo-jwt-secret-key-2026'),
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
 * secrets are weak or default development values are left in place.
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

  if (data.NODE_ENV === 'production') {
    if (
      data.JWT_SECRET.length < 32 ||
      WEAK_SECRETS.has(data.JWT_SECRET.toLowerCase()) ||
      data.JWT_SECRET.startsWith('dev-only-')
    ) {
      throw new Error(
        'Production JWT_SECRET must be a strong non-default secret of at least 32 characters.',
      );
    }
  }

  return Object.freeze({
    nodeEnv: data.NODE_ENV,
    isProd: data.NODE_ENV === 'production',
    isTest: data.NODE_ENV === 'test',
    port: data.PORT,
    mongoUri: data.MONGO_URI,
    jwtSecret: data.JWT_SECRET,
    jwtExpires: data.JWT_EXPIRES,
    clientOrigin: data.CLIENT_ORIGIN,
    enableDemoLogin: data.ENABLE_DEMO_LOGIN,
    useEphemeralDb: data.USE_EPHEMERAL_DB,
  });
}

export const config = parseEnv(process.env);
export default config;
