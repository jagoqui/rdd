import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    name: 'rdd',
    environment: 'node',
    globals: true,
    include: [
      'src/**/__test__/**/*.test.ts',
      'e2e/**/*.test.ts',
      'config/**/__test__/**/*.test.{ts,mjs}',
      'scripts/**/__test__/**/*.test.{ts,mjs}',
    ],
    exclude: [...configDefaults.exclude, 'dist/**', 'assets/**', '.stryker-tmp/**'],
    clearMocks: true,
    mockReset: true,
    restoreMocks: true,
    unstubEnvs: true,
    unstubGlobals: true,
    testTimeout: 30_000,
    hookTimeout: 30_000,
    coverage: {
      provider: 'v8',
      include: ['src/**/{domain,application,infrastructure}/**/*.ts'],
      exclude: ['**/__test__/**', '**/*.d.ts', '**/*.model.ts', '**/*.port.ts', '**/*.constants.ts'],
      reporter: ['text', 'text-summary', 'lcov', 'json-summary'],
      reportsDirectory: 'coverage',
      reportOnFailure: true,
      thresholds: {
        statements: 100,
        branches: 100,
        functions: 100,
        lines: 100,
      },
    },
  },
});
