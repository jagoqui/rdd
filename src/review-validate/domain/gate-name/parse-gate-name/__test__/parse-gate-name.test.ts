import { parseGateName } from '#review-validate/domain/gate-name/parse-gate-name/parse-gate-name.ts';

describe('parseGateName', () => {
  it.each(['post-apply', 'pre-commit', 'pre-push', 'pre-pr', 'release'])('accepts %s', (gate) => {
    expect(parseGateName(gate)).toBe(gate);
  });

  it.each([undefined, '', 'pre-merge', 'Release'])('rejects %s', (gate) => {
    expect(parseGateName(gate)).toBeUndefined();
  });
});
