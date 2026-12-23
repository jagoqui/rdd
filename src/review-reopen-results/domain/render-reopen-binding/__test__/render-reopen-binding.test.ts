import {
  renderReopenBinding,
  sameAuthorization,
} from '#review-reopen-results/domain/render-reopen-binding/render-reopen-binding.ts';

const state = {
  lineage: 'review-one',
  status: 'correction_required',
  worktree: '/repo',
  target: { identity: 'sha256:t' },
  lenses: [],
};
const removed = [
  { role: 'lens', lens: 'risk', order: 0, subjectHash: 's', artifactDigest: 'a', resultHash: 'r' },
  { role: 'refuter', order: 1, subjectHash: 's2', artifactDigest: 'a2', resultHash: 'r2' },
];

describe('renderReopenBinding', () => {
  it('signs the worktree, lineage, revision, target, lenses, removed hashes, actor and reason', () => {
    expect(
      renderReopenBinding('sha256:rev', state, removed, {
        reason: 'wrong input',
        actor: 'maintainer',
        quarantineLenses: ['risk', 'reliability'],
      }),
    ).toBe(
      [
        'rdd.review-result-reopen-authorization/v1',
        'worktree=/repo',
        'lineage=review-one',
        'revision=sha256:rev',
        'target_identity=sha256:t',
        'quarantine_lenses=reliability,risk',
        'removed=lens:risk:0:s:a:r,refuter::1:s2:a2:r2',
        'actor=maintainer',
        'reason=wrong input',
      ].join('\n'),
    );
  });
});

describe('sameAuthorization', () => {
  it('accepts only the identical text', () => {
    expect(sameAuthorization('abc', 'abc')).toBe(true);
    expect(sameAuthorization('abc', 'abd')).toBe(false);
    expect(sameAuthorization('abc', 'abcd')).toBe(false);
  });
});
