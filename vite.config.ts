import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: { target: 'es2023', assetsInlineLimit: 0 },
  // Whoever is slow is not wrong. What has to be quick measures that itself.
  test: { include: ['test/**/*.test.ts'], testTimeout: 30_000 },
});
