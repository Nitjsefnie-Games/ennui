import { defineConfig } from 'vitest/config';

/**
 * These measure how long time away takes to catch up, with little room below their limits. Beside other tests the same month takes up to twice as long from one try to the next, and the
 * yardstick does not follow all of it. So they come once the others are done, one after the other.
 */
const TIMED = ['test/beside.test.ts', 'test/core.test.ts', 'test/month.test.ts'];

export default defineConfig({
  base: './',
  build: { target: 'es2023', assetsInlineLimit: 0 },
  // Whoever is slow is not wrong: this is only for a test that hangs, and no test has a limit of its own. What has to be quick measures that itself.
  test: {
    testTimeout: 300_000,
    projects: [
      { extends: true, test: { name: 'together', include: ['test/**/*.test.ts'], exclude: TIMED } },
      { extends: true, test: { name: 'alone', include: TIMED, maxWorkers: 1, sequence: { groupOrder: 1 } } },
    ],
  },
});
