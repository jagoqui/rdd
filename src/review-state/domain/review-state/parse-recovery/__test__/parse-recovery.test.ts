import { parseRecovery } from '#review-state/domain/review-state/parse-recovery/parse-recovery.ts';

const recovery = {
  predecessorLineage: 'a'.repeat(64),
  predecessorRevision: 'sha256:p',
  disposition: 'escalated',
  reason: 'target moved',
  actor: 'maintainer',
  authorizationSha256: 'b'.repeat(64),
  recoveredAt: '2026-12-23T00:00:00.000Z',
};

describe('parseRecovery', () => {
  it.each(['scope_changed', 'invalidated', 'escalated'])('reads a %s provenance back unchanged', (disposition) => {
    expect(parseRecovery({ ...recovery, disposition })).toEqual({ ...recovery, disposition });
  });

  it.each([
    ['a non-record', 'x'],
    ['an unknown disposition', { ...recovery, disposition: 'forgotten' }],
    ['a missing predecessor lineage', { ...recovery, predecessorLineage: undefined }],
    ['a missing predecessor revision', { ...recovery, predecessorRevision: 1 }],
    ['a missing reason', { ...recovery, reason: undefined }],
    ['a missing actor', { ...recovery, actor: undefined }],
    ['a missing authorization hash', { ...recovery, authorizationSha256: undefined }],
    ['a missing timestamp', { ...recovery, recoveredAt: undefined }],
  ])('rejects %s', (_label, value) => {
    expect(parseRecovery(value)).toBeUndefined();
  });
});
