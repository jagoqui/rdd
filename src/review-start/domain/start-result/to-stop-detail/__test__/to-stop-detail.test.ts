import { STOP_DESCRIPTIONS } from '#review-start/domain/start-result/reason-descriptions.constants.ts';
import { STOP_REASON_CODES } from '#review-start/domain/start-result/start-result.constants.ts';
import { toStopDetail } from '#review-start/domain/start-result/to-stop-detail/to-stop-detail.ts';

describe('toStopDetail', () => {
  it.each(STOP_REASON_CODES)('describes the stop %s', (code) => {
    expect(toStopDetail(code, {})).toEqual({ description: STOP_DESCRIPTIONS[code] });
    expect(STOP_DESCRIPTIONS[code]).not.toBe('');
  });

  it('carries the disabling source and its continuation', () => {
    const continuation = { kind: 'command', command: ['mode', 'enable', '--scope', 'clone'] } as const;

    expect(toStopDetail('rdd_disabled', { source: 'clone', continuation })).toEqual({
      description: STOP_DESCRIPTIONS.rdd_disabled,
      source: 'clone',
      continuation,
    });
  });

  it('carries the reason of an unavailable reviewer backend', () => {
    expect(toStopDetail('reviewer_backend_unavailable', { reason: 'reviewer_credential_missing' })).toEqual({
      description: STOP_DESCRIPTIONS.reviewer_backend_unavailable,
      reason: 'reviewer_credential_missing',
    });
  });
});
