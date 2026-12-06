export default {
  testRunner: 'vitest',
  plugins: ['@stryker-mutator/vitest-runner'],
  vitest: {
    configFile: 'vitest.config.ts',
    related: true,
  },
  mutate: ['src/**/domain/**/*.ts', '!src/**/__test__/**', '!src/**/*.model.ts', '!src/**/*.constants.ts'],
  coverageAnalysis: 'perTest',
  // TypeScript 7 has no JS API for Stryker's tsconfig rewrite; Vitest never type-checks, so the rewrite is skipped.
  tsconfigFile: 'config/stryker/no-tsconfig-rewrite.json',
  reporters: ['clear-text', 'progress', 'html'],
  htmlReporter: { fileName: 'reports/mutation/index.html' },
  tempDirName: '.stryker-tmp',
  thresholds: { high: 90, low: 80, break: 70 },
};
