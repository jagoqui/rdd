import { renderGeneratedSummary } from '#review-capture/domain/role-prompt/render-generated-summary/render-generated-summary.ts';
import {
  CONTENT_OMITTED_KEY,
  DISCLOSURE_KEY,
  OLD_PATH_KEY,
} from '#review-capture/domain/role-prompt/role-prompt.constants.ts';

describe('renderGeneratedSummary', () => {
  it('summarizes a manifest entry with the omission flags and no content', () => {
    const summary = renderGeneratedSummary('dist/gen.js', {
      path: 'dist/gen.js',
      status: 'added',
      binary: false,
      generated: true,
      additions: 40,
      deletions: 2,
    });

    expect(JSON.parse(summary)).toEqual({
      path: 'dist/gen.js',
      status: 'added',
      additions: 40,
      deletions: 2,
      binary: false,
      generated: true,
      [CONTENT_OMITTED_KEY]: true,
      [DISCLOSURE_KEY]: expect.stringContaining('did not examine content hunks'),
    });
  });

  it('keeps the old path of a renamed entry', () => {
    const summary = JSON.parse(
      renderGeneratedSummary('dist/b.js', {
        path: 'dist/b.js',
        oldPath: 'dist/a.js',
        status: 'renamed',
        binary: true,
        generated: true,
        additions: 0,
        deletions: 0,
      }),
    );

    expect(summary).toMatchObject({ path: 'dist/b.js', [OLD_PATH_KEY]: 'dist/a.js', binary: true });
  });

  it('still flags the omission when the manifest has no entry for the path', () => {
    expect(JSON.parse(renderGeneratedSummary('dist/x.js', undefined))).toEqual({
      path: 'dist/x.js',
      generated: true,
      [CONTENT_OMITTED_KEY]: true,
      [DISCLOSURE_KEY]: expect.any(String),
    });
  });
});
