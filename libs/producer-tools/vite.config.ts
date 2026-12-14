import { fileURLToPath } from 'node:url';

import { defineConfig } from 'vitest/config';

export default defineConfig({
  cacheDir: '../../node_modules/.vite/producer-tools',
  resolve: {
    alias: {
      '@video-maker/studio-capabilities/constants': fileURLToPath(
        new URL('../studio-capabilities/src/constants.ts', import.meta.url),
      ),
      '@video-maker/motion-graphics/catalog': fileURLToPath(
        new URL('../motion-graphics/src/catalog.ts', import.meta.url),
      ),
      '@video-maker/timeline-core': fileURLToPath(
        new URL('../timeline-core/src/index.ts', import.meta.url),
      ),
    },
  },
  test: {
    globals: false,
    environment: 'node',
    include: ['src/**/*.spec.ts'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'lcov'],
      reportsDirectory: '../../coverage/libs/producer-tools',
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.spec.ts', 'src/index.ts', 'src/__fixtures__/**', 'src/mcp/main.ts'],
      thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 },
    },
  },
});
