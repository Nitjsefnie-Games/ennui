import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: { target: 'es2023', assetsInlineLimit: 0 },
  // Whoever is slow is not wrong: this is only for a test that hangs, and no test has a limit of its own. What has to be quick measures that itself.
  test: { include: ['test/**/*.test.ts'], testTimeout: 300_000 },
});
