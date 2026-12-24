import { parseResultReopens } from '#review-state/domain/review-state/parse-result-reopens/parse-result-reopens.ts';

const entry = {
  reason: 'wrong input',
  actor: 'maintainer',
  previousRevision: 'sha256:p',
  quarantineLenses: ['risk'],
  removed: [
    { role: 'lens', lens: 'risk', order: 0, subjectHash: 's', artifactDigest: 'a', resultHash: 'r' },
    { role: 'refuter', order: 1, subjectHash: 's2', artifactDigest: 'a2', resultHash: 'r2' },
  ],
  reopenedAt: '2026-12-23T00:00:00.000Z',
};

describe('parseResultReopens', () => {
  it('reads a payload-free audit trail back unchanged', () => {
    expect(parseResultReopens([entry])).toEqual([entry]);
  });

  it.each([
    ['a non-list', {}],
    ['a non-record entry', ['x']],
    ['a missing reason', [{ ...entry, reason: undefined }]],
    ['an unknown lens', [{ ...entry, quarantineLenses: ['speed'] }]],
    ['a non-list removed', [{ ...entry, removed: 'x' }]],
    ['a non-record removed ref', [{ ...entry, removed: ['x'] }]],
    ['an unknown role', [{ ...entry, removed: [{ ...entry.removed[0], role: 'judge' }] }]],
    ['an unknown removed lens', [{ ...entry, removed: [{ ...entry.removed[0], lens: 'speed' }] }]],
    ['a negative order', [{ ...entry, removed: [{ ...entry.removed[0], order: -1 }] }]],
    ['a missing hash', [{ ...entry, removed: [{ ...entry.removed[0], resultHash: 1 }] }]],
  ])('rejects %s', (_name, value) => {
    expect(parseResultReopens(value)).toBeUndefined();
  });
});
