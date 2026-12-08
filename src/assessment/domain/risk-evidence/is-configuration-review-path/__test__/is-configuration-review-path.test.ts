import { isConfigurationReviewPath } from '#assessment/domain/risk-evidence/is-configuration-review-path/is-configuration-review-path.ts';

describe('isConfigurationReviewPath', () => {
  it.each([
    '.env',
    'config/.env.production',
    'a/.ENV.local',
    'go.mod',
    'go.sum',
    'package.json',
    'package-lock.json',
    'pnpm-lock.yaml',
    'yarn.lock',
    'Dockerfile',
    'build/Makefile',
    'config/app.json',
    'config/app.YAML',
    'config/app.yml',
    'pyproject.toml',
    'setup.ini',
    'prod.env',
  ])('recognizes %s as configuration', (path) => {
    expect(isConfigurationReviewPath(path)).toBe(true);
  });

  it.each(['config/env.example', 'src/app.ts', 'README.md', 'service-token-CMakeLists.txt', 'a.mdx'])(
    'does not recognize %s as configuration',
    (path) => {
      expect(isConfigurationReviewPath(path)).toBe(false);
    },
  );
});
