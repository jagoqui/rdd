import { formatTargetEvidence } from '#review-start/domain/target-evidence/format-target-evidence/format-target-evidence.ts';

const base = 'a'.repeat(40);
const candidate = 'b'.repeat(40);
const digest = `sha256:${'c'.repeat(64)}`;

describe('formatTargetEvidence', () => {
  it('joins the version, kind, trees and digest with colons', () => {
    expect(
      formatTargetEvidence({ kind: 'current-changes', baseTree: base, candidateTree: candidate, pathsDigest: digest }),
    ).toBe(`v1:current-changes:${base}:${candidate}:${digest}`);
  });

  it('renders the base-diff kind', () => {
    expect(
      formatTargetEvidence({ kind: 'base-diff', baseTree: base, candidateTree: candidate, pathsDigest: digest }),
    ).toBe(`v1:base-diff:${base}:${candidate}:${digest}`);
  });
});
