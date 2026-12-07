import { buildManifest } from '#review-capture/domain/candidate-context/build-manifest/build-manifest.ts';
import { isGeneratedPath } from '#review-capture/domain/candidate-context/is-generated-path/is-generated-path.ts';
import { createAdded, createFileDiff, createModified, createRenamed } from '#review-capture/domain/patch/patch.mock.ts';

vi.mock('#review-capture/domain/candidate-context/is-generated-path/is-generated-path.ts');

describe('buildManifest', () => {
  beforeEach(() => {
    vi.mocked(isGeneratedPath).mockImplementation((path) => path.startsWith('dist/'));
  });

  it('describes each change in order with its counts and flags', () => {
    expect(
      buildManifest([
        createModified({ path: 'a.ts', diff: createFileDiff({ additions: 2, deletions: 1 }) }),
        createAdded({ path: 'dist/app.js', diff: createFileDiff({ additions: 9 }) }),
        createAdded({ path: 'logo.png', diff: createFileDiff({ binary: true }) }),
      ]),
    ).toEqual([
      { path: 'a.ts', status: 'modified', binary: false, generated: false, additions: 2, deletions: 1 },
      { path: 'dist/app.js', status: 'added', binary: false, generated: true, additions: 9, deletions: 0 },
      { path: 'logo.png', status: 'added', binary: true, generated: false, additions: 0, deletions: 0 },
    ]);
  });

  it('records the old path of a rename', () => {
    expect(buildManifest([createRenamed({ path: 'b.ts', oldPath: 'a.ts' })])).toEqual([
      { path: 'b.ts', oldPath: 'a.ts', status: 'renamed', binary: false, generated: false, additions: 0, deletions: 0 },
    ]);
  });
});
