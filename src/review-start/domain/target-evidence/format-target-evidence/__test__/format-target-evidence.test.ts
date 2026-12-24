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

describe('formatTargetEvidence projection', () => {
  it('keeps the v1 shape for a workspace target, so existing tokens stay valid', () => {
    expect(
      formatTargetEvidence({
        kind: 'current-changes',
        projection: 'workspace',
        baseTree: base,
        candidateTree: candidate,
        pathsDigest: digest,
      }),
    ).toBe(`v1:current-changes:${base}:${candidate}:${digest}`);
  });

  it('renders a staged target as v2 with the projection after the kind, so it never equals a workspace token', () => {
    expect(
      formatTargetEvidence({
        kind: 'current-changes',
        projection: 'staged',
        baseTree: base,
        candidateTree: candidate,
        pathsDigest: digest,
      }),
    ).toBe(`v2:current-changes:staged:${base}:${candidate}:${digest}`);
  });
});
