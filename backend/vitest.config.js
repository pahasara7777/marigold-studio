import { defineConfig } from 'vitest/config';
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/tests/**/*.test.js'],
    env: { NODE_ENV: 'test', MONGODB_URI: process.env.MONGODB_TEST_URI || 'mongodb://127.0.0.1:1/unused', JWT_ACCESS_SECRET: 'test-access-secret-0123456789', JWT_REFRESH_SECRET: 'test-refresh-secret-0123456789', CLIENT_URL: 'http://localhost:5173' },
    fileParallelism: false,
  },
});
