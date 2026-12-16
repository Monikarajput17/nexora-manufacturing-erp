import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    coverage: {
      provider: 'v8',
      include: ['src/**/*.js'],
      exclude: ['src/server.js', 'src/seed/seed.js', 'src/config/checkEnv.js'],
      thresholds: {
        statements: 85,
        branches: 68,
        functions: 90,
        lines: 85,
      },
    },
  },
});
