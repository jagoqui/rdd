import { canonicalizeRiskReasons } from '#assessment/domain/risk-evidence/canonicalize-risk-reasons/canonicalize-risk-reasons.ts';
import type { RiskReason } from '#assessment/domain/risk-reason/risk-reason.model.ts';

describe('canonicalizeRiskReasons', () => {
  it('sorts by code, then signal, then path', () => {
    const reasons: ReadonlyArray<RiskReason> = [
      { code: 'service_token', signal: 'auth', path: 'b.ts' },
      { code: 'hot_path', signal: 'security', path: 'a.ts' },
      { code: 'hot_path', signal: 'auth', path: 'z.ts' },
      { code: 'configuration_change', path: 'c.json' },
    ];

    expect(canonicalizeRiskReasons(reasons)).toEqual([
      { code: 'configuration_change', path: 'c.json' },
      { code: 'hot_path', signal: 'auth', path: 'z.ts' },
      { code: 'hot_path', signal: 'security', path: 'a.ts' },
      { code: 'service_token', signal: 'auth', path: 'b.ts' },
    ]);
  });

  it('orders a reason without a signal before the same code with a signal', () => {
    expect(
      canonicalizeRiskReasons([
        { code: 'hot_path', signal: 'auth', path: 'a.ts' },
        { code: 'hot_path', path: 'a.ts' },
      ]),
    ).toEqual([
      { code: 'hot_path', path: 'a.ts' },
      { code: 'hot_path', signal: 'auth', path: 'a.ts' },
    ]);
  });

  it('keeps the first path in sort order when code and signal repeat', () => {
    expect(
      canonicalizeRiskReasons([
        { code: 'hot_path', signal: 'auth', path: 'b.ts' },
        { code: 'hot_path', signal: 'auth', path: 'a.ts' },
        { code: 'hot_path', signal: 'auth' },
      ]),
    ).toEqual([{ code: 'hot_path', signal: 'auth' }]);
  });

  it('orders a missing path before a present one and de-duplicates reasons with no signal', () => {
    expect(
      canonicalizeRiskReasons([
        { code: 'executable_change', path: 'a.ts' },
        { code: 'executable_change' },
        { code: 'non_executable_only' },
        { code: 'non_executable_only' },
      ]),
    ).toEqual([{ code: 'executable_change' }, { code: 'non_executable_only' }]);
  });

  it('does not mutate its input and returns an empty list for no reasons', () => {
    const reasons: ReadonlyArray<RiskReason> = [
      { code: 'service_token', signal: 'auth', path: 'b.ts' },
      { code: 'hot_path', signal: 'auth', path: 'a.ts' },
    ];

    canonicalizeRiskReasons(reasons);

    expect(reasons.map((reason) => reason.code)).toEqual(['service_token', 'hot_path']);
    expect(canonicalizeRiskReasons([])).toEqual([]);
  });
});
