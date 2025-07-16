import { defineConfig } from 'vitest/config';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig({
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
    fileParallelism: false,
    teardownTimeout: 30000,
    hookTimeout: 30000,
    testTimeout: 30000,
    coverage: {
      reporter: ['text', 'json', 'html'],
      exclude: ['node_modules/', 'dist/']
    }
  },
  resolve: {
    alias: {
      '../../utils/app.js': path.resolve(__dirname, './tests/utils/app.ts'),
      '../../utils/test-utils.js': path.resolve(__dirname, './tests/utils/test-utils.ts'),
    },
  },
});
