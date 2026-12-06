import { readReasonSignal } from '#consent/domain/consent-envelope/read-reason-signal/read-reason-signal.ts';

describe('readReasonSignal', () => {
  it('reads the signal a reason names in its detail', () => {
    expect(readReasonSignal({ code: 'hot_path', detail: 'signal: shell_process' })).toBe('shell_process');
  });

  it.each([undefined, '', 'item 3 (label): reason', 'signal: ', 'signal: a b', 'a signal: auth'])(
    'reads no signal from the detail %j',
    (detail) => {
      const reason = detail === undefined ? { code: 'hot_path' } : { code: 'hot_path', detail };

      expect(readReasonSignal(reason)).toBeUndefined();
    },
  );
});
