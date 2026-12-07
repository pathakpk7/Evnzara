import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['dist-test/test/**/*.spec.js'],
    testTimeout: 60000,
    hookTimeout: 45000,
  },
});
