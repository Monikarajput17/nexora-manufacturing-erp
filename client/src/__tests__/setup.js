import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

afterEach(() => {
  cleanup();
  sessionStorage.clear();
});

// Minimal ResizeObserver mock for Recharts in JSDOM
globalThis.ResizeObserver =
  globalThis.ResizeObserver ||
  class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  };

// Prevent real network calls during unit tests unless explicitly mocked
globalThis.fetch = vi.fn(() =>
  Promise.resolve({
    ok: false,
    status: 503,
    json: () => Promise.resolve({}),
  }),
);
