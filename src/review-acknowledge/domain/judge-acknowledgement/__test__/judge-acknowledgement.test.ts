import { createApprovedState } from '#review-acknowledge/domain/approved-authority/approved-authority.mock.ts';
import { judgeAcknowledgement } from '#review-acknowledge/domain/judge-acknowledgement/judge-acknowledgement.ts';

const TOKEN = 'c'.repeat(64);
const approved = createApprovedState({ acknowledgementToken: TOKEN });
const request = (overrides = {}) => ({
  lineage: approved.lineage,
  target: approved.target.identity,
  expectedRevision: `sha256:${'b'.repeat(64)}`,
  token: TOKEN,
  ...overrides,
});

describe('judgeAcknowledgement', () => {
  it('accepts the exact target and token of an approved record', () => {
    expect(judgeAcknowledgement(approved, request())).toBeUndefined();
  });

  it.each(['reviewing', 'correction_required', 'validating', 'escalated', 'invalidated'] as const)(
    'refuses a record in %s',
    (status) => {
      expect(judgeAcknowledgement({ ...approved, status }, request())).toBe('state_not_approved');
    },
  );

  it('refuses another target, a record without a valid pending token and a different token', () => {
    expect(judgeAcknowledgement(approved, request({ target: `sha256:${'d'.repeat(64)}` }))).toBe('target_mismatch');
    const { acknowledgementToken: _token, ...withoutToken } = approved;
    expect(judgeAcknowledgement(withoutToken, request())).toBe('acknowledgement_missing');
    expect(judgeAcknowledgement({ ...approved, acknowledgementToken: 'short' }, request())).toBe(
      'acknowledgement_missing',
    );
    expect(judgeAcknowledgement(approved, request({ token: 'd'.repeat(64) }))).toBe('token_mismatch');
  });
});
