import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['prototype/src/**/*.test.ts', 'design-system/**/*.test.{js,mjs}'],
    environment: 'node',
  },
});
