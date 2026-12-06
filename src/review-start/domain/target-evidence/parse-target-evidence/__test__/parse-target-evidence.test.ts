import { formatTargetEvidence } from '#review-start/domain/target-evidence/format-target-evidence/format-target-evidence.ts';
import { parseTargetEvidence } from '#review-start/domain/target-evidence/parse-target-evidence/parse-target-evidence.ts';

const base = 'a'.repeat(40);
const candidate = 'b'.repeat(40);
const digest = `sha256:${'c'.repeat(64)}`;
const valid = `v1:base-diff:${base}:${candidate}:${digest}`;

describe('parseTargetEvidence', () => {
  it.each(['current-changes', 'base-diff'] as const)('parses a %s token, digest colon included', (kind) => {
    expect(parseTargetEvidence(`v1:${kind}:${base}:${candidate}:${digest}`)).toEqual({
      kind: 'parsed',
      evidence: { kind, baseTree: base, candidateTree: candidate, pathsDigest: digest },
    });
  });

  it('accepts 64-hex tree ids', () => {
    const wide = 'd'.repeat(64);

    expect(parseTargetEvidence(`v1:base-diff:${wide}:${wide}:${digest}`)).toMatchObject({ kind: 'parsed' });
  });

  it('round-trips through the formatter', () => {
    const evidence = { kind: 'base-diff', baseTree: base, candidateTree: candidate, pathsDigest: digest } as const;

    expect(parseTargetEvidence(formatTargetEvidence(evidence))).toEqual({ kind: 'parsed', evidence });
  });

  it.each([
    ['empty', ''],
    ['wrong version', valid.replace('v1', 'v2')],
    ['unknown kind', valid.replace('base-diff', 'staged')],
    ['empty kind', valid.replace('base-diff', '')],
    ['short base tree', `v1:base-diff:${'a'.repeat(39)}:${candidate}:${digest}`],
    ['uppercase base tree', `v1:base-diff:${'A'.repeat(40)}:${candidate}:${digest}`],
    ['empty base tree', `v1:base-diff::${candidate}:${digest}`],
    ['41-hex candidate tree', `v1:base-diff:${base}:${'b'.repeat(41)}:${digest}`],
    ['non-hex candidate tree', `v1:base-diff:${base}:${'g'.repeat(40)}:${digest}`],
    ['digest without prefix', `v1:base-diff:${base}:${candidate}:${'c'.repeat(64)}`],
    ['short digest', `v1:base-diff:${base}:${candidate}:sha256:${'c'.repeat(63)}`],
    ['digest with a trailing field', `${valid}:extra`],
    ['too few fields', `v1:base-diff:${base}:${candidate}`],
    ['surrounding whitespace', ` ${valid}`],
    ['trailing newline', `${valid}\n`],
  ])('rejects a token with %s', (_label, token) => {
    expect(parseTargetEvidence(token)).toEqual({ kind: 'invalid' });
  });
});
