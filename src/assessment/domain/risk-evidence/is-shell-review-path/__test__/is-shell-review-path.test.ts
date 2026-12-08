import { isShellReviewPath } from '#assessment/domain/risk-evidence/is-shell-review-path/is-shell-review-path.ts';

describe('isShellReviewPath', () => {
  it.each([
    'tools/run.sh',
    'tools/run.bash',
    'tools/RUN.ZSH',
    '.github/workflows/ci.yml',
    '.github/workflows/ci.yaml',
    '.github/workflows/nested/ci.YML',
  ])('recognizes %s', (path) => {
    expect(isShellReviewPath(path)).toBe(true);
  });

  it.each([
    'config/app.yaml',
    'config/app.yml',
    'github/workflows/ci.yml',
    'tools/run.sh.txt',
    'tools/run',
    'tools/run.fish',
  ])('rejects %s', (path) => {
    expect(isShellReviewPath(path)).toBe(false);
  });
});
