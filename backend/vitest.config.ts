import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Resolves the path aliases declared in tsconfig.json, including the ones
  // added by `nest g library`. Requires Vite 8, which ships this option.
  resolve: { tsconfigPaths: true },
  test: {
    globals: true,
    root: './',
    env: {
      NODE_ENV: 'test',
      DATABASE_URL: 'postgresql://test:test@localhost:5432/test_db',
      ALLOWED_ORIGIN: 'http://localhost:5173',
      JWT_ACCESS_SECRET: 'dummy-access-secret-for-tests',
      JWT_REFRESH_SECRET: 'dummy-refresh-secret-for-tests',
    },
    include: ['**/*.spec.ts'],
    coverage: {
      reporter: ['text', 'lcov'],
    },
  },
});
