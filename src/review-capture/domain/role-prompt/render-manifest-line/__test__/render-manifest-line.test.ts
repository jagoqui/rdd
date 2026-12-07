import { renderManifestLine } from '#review-capture/domain/role-prompt/render-manifest-line/render-manifest-line.ts';
import { OLD_PATH_KEY } from '#review-capture/domain/role-prompt/role-prompt.constants.ts';

describe('renderManifestLine', () => {
  it('renders every changed path on one marked line in manifest order', () => {
    const line = renderManifestLine([
      { path: 'a.ts', status: 'modified', binary: false, generated: false, additions: 1, deletions: 2 },
      { path: 'b.ts', oldPath: 'c.ts', status: 'renamed', binary: false, generated: true, additions: 0, deletions: 0 },
    ]);

    expect(line.startsWith('RDD_REVIEW_MANIFEST ')).toBe(true);
    expect(JSON.parse(line.slice('RDD_REVIEW_MANIFEST '.length))).toEqual([
      { path: 'a.ts', status: 'modified', binary: false, generated: false, additions: 1, deletions: 2 },
      {
        path: 'b.ts',
        [OLD_PATH_KEY]: 'c.ts',
        status: 'renamed',
        binary: false,
        generated: true,
        additions: 0,
        deletions: 0,
      },
    ]);
  });

  it('renders an empty manifest as an empty list', () => {
    expect(renderManifestLine([])).toBe('RDD_REVIEW_MANIFEST []');
  });
});
