import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    setupFiles: ['tests/setup.ts'],
    // Some tests wait out the 5 second supplier limit.
    testTimeout: 30_000,
    // The first run downloads a Temporal test server.
    hookTimeout: 120_000,
  },
});
