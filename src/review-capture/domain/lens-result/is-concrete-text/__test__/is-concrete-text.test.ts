import { isConcreteText } from '#review-capture/domain/lens-result/is-concrete-text/is-concrete-text.ts';

describe('isConcreteText', () => {
  it.each(['diff: internal/a.go:7', 'x', 'passed the review of the diff'])('accepts %j', (text) => {
    expect(isConcreteText(text)).toBe(true);
  });

  it.each(['', '   ', 'n/a', 'N/A', 'na', 'None', ' TODO ', 'tbd', 'pass', 'Passed', 'success', 'placeholder'])(
    'rejects the empty or placeholder text %j',
    (text) => {
      expect(isConcreteText(text)).toBe(false);
    },
  );
});
