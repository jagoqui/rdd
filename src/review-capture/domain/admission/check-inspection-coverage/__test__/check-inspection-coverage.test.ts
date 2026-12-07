import { checkInspectionCoverage } from '#review-capture/domain/admission/check-inspection-coverage/check-inspection-coverage.ts';

const MANIFEST = ['internal/a.go', 'internal/b.go'];

describe('checkInspectionCoverage', () => {
  it.each([
    ['the manifest in order', ['internal/a.go', 'internal/b.go']],
    ['the manifest unordered', ['internal/b.go', 'internal/a.go']],
  ])('accepts %s', (_name, paths) => {
    expect(checkInspectionCoverage(paths, MANIFEST)).toBeUndefined();
  });

  it('accepts an empty manifest with empty coverage', () => {
    expect(checkInspectionCoverage([], [])).toBeUndefined();
  });

  it('rejects a duplicate path as not canonical', () => {
    expect(checkInspectionCoverage(['internal/a.go', 'internal/a.go', 'internal/b.go'], MANIFEST)).toEqual({
      kind: 'rejected',
      reason: 'out_of_scope',
      detail: 'inspection_paths_not_canonical',
    });
  });

  it.each(['./internal/a.go', '/abs/a.go', '../a.go', 'internal//a.go'])(
    'rejects the non canonical path %s',
    (path) => {
      expect(checkInspectionCoverage([path, 'internal/b.go'], MANIFEST)).toMatchObject({
        reason: 'out_of_scope',
        detail: 'inspection_paths_not_canonical',
      });
    },
  );

  it('rejects a missing manifest path as a coverage gap and counts without naming paths', () => {
    expect(checkInspectionCoverage(['internal/a.go'], MANIFEST)).toEqual({
      kind: 'rejected',
      reason: 'coverage',
      detail: 'missing_frozen_manifest_paths:1',
    });
  });

  it('rejects a foreign path as out of scope and counts without naming it', () => {
    const outcome = checkInspectionCoverage(['internal/a.go', 'outside/private.go', 'internal/b.go'], MANIFEST);

    expect(outcome).toEqual({ kind: 'rejected', reason: 'out_of_scope', detail: 'foreign_inspection_paths:1' });
    expect(JSON.stringify(outcome)).not.toContain('private');
  });

  it('reports the foreign paths first when paths are also missing', () => {
    expect(checkInspectionCoverage(['outside/x.go'], MANIFEST)).toMatchObject({
      reason: 'out_of_scope',
      detail: 'foreign_inspection_paths:1',
    });
  });

  it('rejects empty coverage of a non empty manifest', () => {
    expect(checkInspectionCoverage([], MANIFEST)).toMatchObject({
      reason: 'coverage',
      detail: 'missing_frozen_manifest_paths:2',
    });
  });
});
