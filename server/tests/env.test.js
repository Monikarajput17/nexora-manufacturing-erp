import { describe, expect, it } from 'vitest';
import { parseEnv } from '../src/config/env.js';

describe('Environment validation (parseEnv)', () => {
  it('rejects missing, weak, or default JWT_SECRET in production and disables demo login', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'production',
        MONGO_URI: 'mongodb://127.0.0.1:27017/nexora',
      }),
    ).toThrow(/Production JWT_SECRET/);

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

  it('forces enableDemoLogin to false in production even if ENABLE_DEMO_LOGIN=true', () => {
    const cfg = parseEnv({
      NODE_ENV: 'production',
      PORT: '6000',
      JWT_SECRET: 'X9!kP2vL8qW4mR7zN3bT6yH1cF5jD0sA',
      MONGO_URI: 'mongodb://127.0.0.1:27017/nexora_prod',
      ENABLE_DEMO_LOGIN: 'true',
    });
    expect(cfg.isProd).toBe(true);
    expect(cfg.port).toBe(6000);
    expect(cfg.enableDemoLogin).toBe(false);
  });

  it('generates distinct CSPRNG JWT secrets in development when omitted', () => {
    const first = parseEnv({ NODE_ENV: 'development' });
    const second = parseEnv({ NODE_ENV: 'development' });
    expect(first.jwtSecret.length).toBeGreaterThanOrEqual(64);
    expect(first.jwtSecret).not.toBe(second.jwtSecret);
  });

  it('rejects short JWT_SECRET in development and respects ENABLE_DEMO_LOGIN=false', () => {
    expect(() =>
      parseEnv({
        NODE_ENV: 'development',
        JWT_SECRET: 'too-short',
      }),
    ).toThrow(/at least 16 characters/);

    const disabledCfg = parseEnv({
      NODE_ENV: 'development',
      ENABLE_DEMO_LOGIN: 'false',
    });
    expect(disabledCfg.enableDemoLogin).toBe(false);
    expect(disabledCfg.isProd).toBe(false);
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
