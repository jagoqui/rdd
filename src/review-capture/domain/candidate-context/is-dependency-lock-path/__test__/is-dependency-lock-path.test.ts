import { isDependencyLockPath } from '#review-capture/domain/candidate-context/is-dependency-lock-path/is-dependency-lock-path.ts';

describe('isDependencyLockPath', () => {
  it.each(['package-lock.json', 'a/b/yarn.lock', 'pnpm-lock.yaml', 'x/go.sum', 'Cargo.lock', 'npm-shrinkwrap.json'])(
    'accepts %s',
    (path) => {
      expect(isDependencyLockPath(path)).toBe(true);
    },
  );

  it.each(['package.json', 'src/yarn.lock.ts', 'my-package-lock.json', 'lock'])('rejects %s', (path) => {
    expect(isDependencyLockPath(path)).toBe(false);
  });
});
