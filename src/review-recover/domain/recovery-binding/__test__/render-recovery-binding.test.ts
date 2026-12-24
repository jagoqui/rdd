import {
  authorizationSha256,
  renderRecoveryBinding,
  sameAuthorization,
} from '#review-recover/domain/recovery-binding/render-recovery-binding.ts';

const subject = {
  repository: '/repo',
  predecessorLineage: 'pred',
  predecessorRevision: 'sha256:r',
  successorLineage: 'succ',
  disposition: 'escalated' as const,
  targetIdentity: 'sha256:t',
};

describe('renderRecoveryBinding', () => {
  it('renders nine LF-separated lines naming every bound fact, with no trailing newline', () => {
    expect(renderRecoveryBinding(subject, { actor: 'maintainer', reason: 'target moved' })).toBe(
      [
        'rdd.review-recovery-authorization/v1',
        'repository=/repo',
        'predecessor_lineage=pred',
        'predecessor_revision=sha256:r',
        'successor_lineage=succ',
        'disposition=escalated',
        'target_identity=sha256:t',
        'actor=maintainer',
        'reason=target moved',
      ].join('\n'),
    );
  });

  it.each([
    ['repository', { repository: '/other' }],
    ['predecessor lineage', { predecessorLineage: 'other' }],
    ['predecessor revision', { predecessorRevision: 'sha256:x' }],
    ['successor lineage', { successorLineage: 'other' }],
    ['disposition', { disposition: 'invalidated' as const }],
    ['target identity', { targetIdentity: 'sha256:other' }],
  ])('changes the signed text when the %s changes', (_label, override) => {
    const signer = { actor: 'a', reason: 'r' };

    expect(renderRecoveryBinding({ ...subject, ...override }, signer)).not.toBe(renderRecoveryBinding(subject, signer));
  });
});

describe('sameAuthorization', () => {
  it('accepts only identical text', () => {
    expect(sameAuthorization('abc', 'abc')).toBe(true);
    expect(sameAuthorization('abc', 'abd')).toBe(false);
  });

  it('rejects a different length without comparing content', () => {
    expect(sameAuthorization('abc', 'abcd')).toBe(false);
  });
});

describe('authorizationSha256', () => {
  it('is the lowercase hex sha-256 of the text, pinned with a value computed outside the code under test', () => {
    expect(authorizationSha256('signed')).toBe('4a3cdfae6f291c8f544daea5b72905cf9e74c1ed427d831ad0d7ca00c73c794d');
  });
});
