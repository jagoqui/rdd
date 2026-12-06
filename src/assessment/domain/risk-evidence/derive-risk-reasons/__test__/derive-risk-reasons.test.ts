import { createDiffStat } from '#assessment/domain/risk-evidence/__test__/diff-stat.fixture.ts';
import { canonicalizeRiskReasons } from '#assessment/domain/risk-evidence/canonicalize-risk-reasons/canonicalize-risk-reasons.ts';
import { deriveRiskReasons } from '#assessment/domain/risk-evidence/derive-risk-reasons/derive-risk-reasons.ts';
import { fallbackRiskReason } from '#assessment/domain/risk-evidence/fallback-risk-reason/fallback-risk-reason.ts';
import { hotPathRiskSignals } from '#assessment/domain/risk-evidence/hot-path-risk-signals/hot-path-risk-signals.ts';
import { isExecutableModeChanged } from '#assessment/domain/risk-evidence/is-executable-mode-changed/is-executable-mode-changed.ts';
import { isSemanticRiskEligible } from '#assessment/domain/risk-evidence/is-semantic-risk-eligible/is-semantic-risk-eligible.ts';
import { isServiceTokenReviewPath } from '#assessment/domain/risk-evidence/is-service-token-review-path/is-service-token-review-path.ts';
import { isShellReviewPath } from '#assessment/domain/risk-evidence/is-shell-review-path/is-shell-review-path.ts';
import { isTestRiskPath } from '#assessment/domain/risk-evidence/is-test-risk-path/is-test-risk-path.ts';
import type { RiskReason } from '#assessment/domain/risk-reason/risk-reason.model.ts';

vi.mock('#assessment/domain/risk-evidence/canonicalize-risk-reasons/canonicalize-risk-reasons.ts');
vi.mock('#assessment/domain/risk-evidence/fallback-risk-reason/fallback-risk-reason.ts');
vi.mock('#assessment/domain/risk-evidence/hot-path-risk-signals/hot-path-risk-signals.ts');
vi.mock('#assessment/domain/risk-evidence/is-executable-mode-changed/is-executable-mode-changed.ts');
vi.mock('#assessment/domain/risk-evidence/is-semantic-risk-eligible/is-semantic-risk-eligible.ts');
vi.mock('#assessment/domain/risk-evidence/is-service-token-review-path/is-service-token-review-path.ts');
vi.mock('#assessment/domain/risk-evidence/is-shell-review-path/is-shell-review-path.ts');
vi.mock('#assessment/domain/risk-evidence/is-test-risk-path/is-test-risk-path.ts');

const isPassiveCandidate = (): boolean => true;
const derive = (stats: ReadonlyArray<ReturnType<typeof createDiffStat>>): ReadonlyArray<RiskReason> =>
  deriveRiskReasons({ stats, contradictedPaths: new Set(), isPassiveCandidate });

beforeEach(() => {
  vi.mocked(canonicalizeRiskReasons).mockImplementation((reasons) => reasons);
  vi.mocked(fallbackRiskReason).mockReturnValue({ code: 'non_executable_only' });
  vi.mocked(hotPathRiskSignals).mockReturnValue([]);
  vi.mocked(isExecutableModeChanged).mockReturnValue(false);
  vi.mocked(isSemanticRiskEligible).mockReturnValue(true);
  vi.mocked(isServiceTokenReviewPath).mockReturnValue(false);
  vi.mocked(isShellReviewPath).mockReturnValue(false);
  vi.mocked(isTestRiskPath).mockReturnValue(false);
});

describe('deriveRiskReasons evidence', () => {
  it('derives a service_token auth reason from an eligible, non-test path', () => {
    vi.mocked(isServiceTokenReviewPath).mockReturnValue(true);

    expect(derive([createDiffStat({ path: 'a/service_token.go' })])).toEqual([
      { code: 'service_token', signal: 'auth', path: 'a/service_token.go' },
    ]);
  });

  it('does not derive a service_token reason from a test path', () => {
    vi.mocked(isServiceTokenReviewPath).mockReturnValue(true);
    vi.mocked(isTestRiskPath).mockReturnValue(true);

    expect(derive([createDiffStat({ path: 'a/service_token_test.go' })])).toEqual([{ code: 'non_executable_only' }]);
  });

  it('derives a shell_source shell_process reason from a shell path', () => {
    vi.mocked(isShellReviewPath).mockReturnValue(true);

    expect(derive([createDiffStat({ path: 'tools/run.sh' })])).toEqual([
      { code: 'shell_source', signal: 'shell_process', path: 'tools/run.sh' },
    ]);
  });

  it('derives no name evidence from a stat that is not semantically eligible', () => {
    vi.mocked(isSemanticRiskEligible).mockReturnValue(false);
    vi.mocked(isServiceTokenReviewPath).mockReturnValue(true);
    vi.mocked(isShellReviewPath).mockReturnValue(true);

    expect(derive([createDiffStat({ path: 'docs/service_token.sh' })])).toEqual([{ code: 'non_executable_only' }]);
  });

  it('derives an executable_mode permissions reason from the mode transition', () => {
    vi.mocked(isExecutableModeChanged).mockReturnValue(true);
    const stat = createDiffStat({ path: 'tools/run.txt', oldMode: 0o100644, newMode: 0o100755 });

    expect(derive([stat])).toEqual([{ code: 'executable_mode', signal: 'permissions', path: 'tools/run.txt' }]);
    expect(isExecutableModeChanged).toHaveBeenCalledWith(0o100644, 0o100755);
  });

  it('derives one hot_path reason per signal of a non-generated path', () => {
    vi.mocked(hotPathRiskSignals).mockReturnValue(['auth', 'security']);

    expect(derive([createDiffStat({ path: 'auth/security.ts' })])).toEqual([
      { code: 'hot_path', signal: 'auth', path: 'auth/security.ts' },
      { code: 'hot_path', signal: 'security', path: 'auth/security.ts' },
    ]);
  });

  it('derives no hot_path reason from a generated stat', () => {
    vi.mocked(hotPathRiskSignals).mockReturnValue(['auth']);

    expect(derive([createDiffStat({ path: 'auth/golden.ts', generated: true })])).toEqual([
      { code: 'non_executable_only' },
    ]);
    expect(hotPathRiskSignals).not.toHaveBeenCalled();
  });
});

describe('deriveRiskReasons composition', () => {
  it('collects the evidence of every stat and hands it to the canonicalizer', () => {
    vi.mocked(isShellReviewPath).mockImplementation((path) => path.endsWith('.sh'));
    vi.mocked(hotPathRiskSignals).mockImplementation((path) => (path.includes('payments') ? ['payments'] : []));
    const stats = [createDiffStat({ path: 'a.sh' }), createDiffStat({ path: 'payments/x.ts' })];

    const reasons = derive(stats);

    expect(reasons).toEqual([
      { code: 'shell_source', signal: 'shell_process', path: 'a.sh' },
      { code: 'hot_path', signal: 'payments', path: 'payments/x.ts' },
    ]);
    expect(canonicalizeRiskReasons).toHaveBeenCalledWith(reasons);
  });

  it('falls back to the fallback reason when no evidence exists', () => {
    vi.mocked(fallbackRiskReason).mockReturnValue({ code: 'configuration_change', path: 'app.json' });
    const stats = [createDiffStat({ path: 'app.json' })];
    const contradictedPaths = new Set(['x']);

    const reasons = deriveRiskReasons({ stats, contradictedPaths, isPassiveCandidate });

    expect(reasons).toEqual([{ code: 'configuration_change', path: 'app.json' }]);
    expect(fallbackRiskReason).toHaveBeenCalledWith({ stats, contradictedPaths, isPassiveCandidate });
  });

  it('does not consult the fallback when evidence exists', () => {
    vi.mocked(isShellReviewPath).mockReturnValue(true);

    derive([createDiffStat({ path: 'a.sh' })]);

    expect(fallbackRiskReason).not.toHaveBeenCalled();
  });

  it('returns the canonicalized list', () => {
    const canonical: ReadonlyArray<RiskReason> = [{ code: 'hot_path', signal: 'auth', path: 'x' }];
    vi.mocked(canonicalizeRiskReasons).mockReturnValue(canonical);

    expect(derive([createDiffStat()])).toBe(canonical);
  });
});
