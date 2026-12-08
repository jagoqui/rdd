import { failureCodeOfError } from '#review-command/domain/failure-envelope/failure-code-of-error/failure-code-of-error.ts';
import { FAILURE_CATALOG } from '#review-command/domain/failure-envelope/failure-envelope.constants.ts';

const withCode = (code: string): Error => Object.assign(new Error('secret /home/user/path'), { code });

describe('failureCodeOfError', () => {
  it.each([
    'review_state_corrupt',
    'review_store_lock_timeout',
    'review_state_immutable',
    'review_state_transition_illegal',
    'invalid_lineage_id',
    'terminal_consumption_invalid',
    'repository_layout_invalid',
    'repository_feature_unsupported',
  ])('keeps the typed code %s', (code) => {
    expect(Object.keys(FAILURE_CATALOG)).toContain(code);
    expect(failureCodeOfError(withCode(code))).toBe(code);
  });

  it.each([
    ['an error with a code the catalog does not know', withCode('ENOENT')],
    ['an error without a code', new Error('boom')],
    ['an error whose code is not a string', Object.assign(new Error('boom'), { code: 7 })],
    ['a rejected string', 'boom'],
    ['undefined', undefined],
    ['a request-level code that is not an error code', withCode('flag_unknown')],
  ])('maps %s to internal_error', (_label, error) => {
    expect(failureCodeOfError(error)).toBe('internal_error');
  });
});
