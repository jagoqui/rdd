import { isConcreteEvidence } from '#review-capture/domain/role-prompt/is-concrete-evidence/is-concrete-evidence.ts';

describe('isConcreteEvidence', () => {
  it.each(['src/a.ts:3 reads the stale value', 'x', 'passes the suite on line 4'])('accepts %j', (value) => {
    expect(isConcreteEvidence(value)).toBe(true);
  });

  it.each(['', '   ', 'n/a', 'N/A', ' None ', 'TODO', 'tbd', 'pass', 'Passed', 'success', 'placeholder', 'NA'])(
    'refuses %j',
    (value) => {
      expect(isConcreteEvidence(value)).toBe(false);
    },
  );
});
