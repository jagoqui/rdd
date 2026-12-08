import { isDependencyLockPath } from '#review-capture/domain/candidate-context/is-dependency-lock-path/is-dependency-lock-path.ts';
import { isGeneratedPath } from '#review-capture/domain/candidate-context/is-generated-path/is-generated-path.ts';

vi.mock('#review-capture/domain/candidate-context/is-dependency-lock-path/is-dependency-lock-path.ts');

describe('isGeneratedPath', () => {
  beforeEach(() => {
    vi.mocked(isDependencyLockPath).mockReturnValue(false);
  });

  it.each([
    'dist/app.js',
    'packages/web/dist/app.js',
    'src/vendor/lib.ts',
    'node_modules/pkg/index.js',
    'assets/app.min.js',
    'assets/site.min.css',
    'assets/app.js.map',
    'assets/site.css.map',
    'api/service.pb.go',
    'cmd/testdata/golden/out.golden',
    'testdata/golden/out.golden',
  ])('flags %s', (path) => {
    expect(isGeneratedPath(path)).toBe(true);
  });

  it.each([
    'src/app.ts',
    'src/distance/a.ts',
    'src/dist.ts',
    'src/vendors/a.ts',
    'testdata/golden/out.txt',
    'testdata/other/out.golden',
  ])('does not flag %s', (path) => {
    expect(isGeneratedPath(path)).toBe(false);
  });

  it('flags a dependency lock file', () => {
    vi.mocked(isDependencyLockPath).mockReturnValue(true);

    expect(isGeneratedPath('pnpm-lock.yaml')).toBe(true);
    expect(isDependencyLockPath).toHaveBeenCalledWith('pnpm-lock.yaml');
  });
});
