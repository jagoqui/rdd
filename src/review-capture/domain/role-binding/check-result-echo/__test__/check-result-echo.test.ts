import type { LensResult } from '#review-capture/domain/lens-result/lens-result.model.ts';
import { checkResultEcho } from '#review-capture/domain/role-binding/check-result-echo/check-result-echo.ts';

const HASH = `sha256:${'2'.repeat(64)}`;
const result = (overrides: Partial<LensResult> = {}): LensResult => ({
  inspection: { status: 'completed', paths: [] },
  findings: [],
  evidence: ['e'],
  ...overrides,
});

describe('checkResultEcho', () => {
  it('accepts a result that echoes nothing', () => {
    expect(checkResultEcho(result(), HASH, 'reliability')).toBeUndefined();
  });

  it('accepts echoes that equal the binding', () => {
    expect(checkResultEcho(result({ subjectHash: HASH, lens: 'reliability' }), HASH, 'reliability')).toBeUndefined();
  });

  it('rejects another subject hash as a binding mismatch', () => {
    expect(checkResultEcho(result({ subjectHash: `sha256:${'9'.repeat(64)}` }), HASH, 'reliability')).toEqual({
      kind: 'rejected',
      reason: 'binding_mismatch',
      detail: 'subject_hash echo differs from the bound subject',
    });
  });

  it('rejects another lens as a binding mismatch', () => {
    expect(checkResultEcho(result({ lens: 'risk' }), HASH, 'reliability')).toEqual({
      kind: 'rejected',
      reason: 'binding_mismatch',
      detail: 'lens echo risk differs from the bound lens reliability',
    });
  });
});
