import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  build: { target: 'es2023', assetsInlineLimit: 0 },
  test: { include: ['test/**/*.test.ts'] },
});
