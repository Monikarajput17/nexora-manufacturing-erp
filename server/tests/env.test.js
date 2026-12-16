import { describe, expect, it } from 'vitest';
import { parseEnv } from '../src/config/env.js';

describe('Environment validation (parseEnv)', () => {
  it('rejects weak or default JWT_SECRET in production', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'production',
        JWT_SECRET: 'change-me-in-prod',
        MONGO_URI: 'mongodb://127.0.0.1:27017/nexora',
      }),
    ).toThrow(/Production JWT_SECRET/);

    expect(() =>
      parseEnv({
        NODE_ENV: 'production',
        JWT_SECRET: 'dev-only-nexora-erp-demo-jwt-secret-key-2026',
        MONGO_URI: 'mongodb://127.0.0.1:27017/nexora',
      }),
    ).toThrow(/Production JWT_SECRET/);
  });

  it('accepts strong non-default secret in production', () => {
    const cfg = parseEnv({
      NODE_ENV: 'production',
      PORT: '6000',
      JWT_SECRET: 'X9!kP2vL8qW4mR7zN3bT6yH1cF5jD0sA',
      MONGO_URI: 'mongodb://127.0.0.1:27017/nexora_prod',
      ENABLE_DEMO_LOGIN: 'false',
    });
    expect(cfg.isProd).toBe(true);
    expect(cfg.port).toBe(6000);
    expect(cfg.enableDemoLogin).toBe(false);
  });

  it('rejects invalid PORT values', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'development',
        PORT: '99999',
      }),
    ).toThrow(/Invalid environment configuration/);
  });
});
