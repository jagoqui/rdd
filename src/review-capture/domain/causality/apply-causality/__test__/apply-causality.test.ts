import { applyCausality } from '#review-capture/domain/causality/apply-causality/apply-causality.ts';
import { findingSupportsCausality } from '#review-capture/domain/causality/finding-supports-causality/finding-supports-causality.ts';
import type { ChangedLineIndex } from '#review-capture/domain/changed-line/changed-line.model.ts';
import type { LensFinding, WireSeverity } from '#review-capture/domain/lens-result/lens-result.model.ts';
import type { CausalDisposition } from '#review-capture/domain/review-finding/review-finding.model.ts';

vi.mock('#review-capture/domain/causality/finding-supports-causality/finding-supports-causality.ts');

const lineIndex: ChangedLineIndex = {
  addedLines: () => undefined,
  lineCount: () => undefined,
  isDegraded: () => false,
};
const finding = (id: string, severity: WireSeverity, causalDisposition?: CausalDisposition): LensFinding => ({
  id,
  severity,
  location: { path: 'a.go', startLine: 1, endLine: 1 },
  claim: 'c',
  proofRefs: ['p'],
  evidenceClass: 'deterministic',
  ...(causalDisposition === undefined ? {} : { causalDisposition }),
});

describe('applyCausality', () => {
  it('keeps a supported claim as it is', () => {
    vi.mocked(findingSupportsCausality).mockReturnValue('supported');
    const claim = finding('R3-001', 'BLOCKER', 'introduced');

    expect(applyCausality([claim], lineIndex)).toEqual({ kind: 'applied', findings: [claim], downgraded: [] });
    expect(findingSupportsCausality).toHaveBeenCalledWith(claim, lineIndex);
  });

  it.each(['introduced', 'worsened', 'behavior-activated'] as const)(
    'downgrades an unsupported %s claim of a CRITICAL finding to unknown',
    (disposition) => {
      vi.mocked(findingSupportsCausality).mockReturnValue('unsupported');

      expect(applyCausality([finding('R3-001', 'CRITICAL', disposition)], lineIndex)).toEqual({
        kind: 'applied',
        findings: [finding('R3-001', 'CRITICAL', 'unknown')],
        downgraded: ['R3-001'],
      });
    },
  );

  it('downgrades only the unsupported claims and keeps the order', () => {
    vi.mocked(findingSupportsCausality).mockReturnValueOnce('supported').mockReturnValueOnce('unsupported');
    const first = finding('R3-001', 'BLOCKER', 'introduced');
    const second = finding('R3-002', 'BLOCKER', 'worsened');

    expect(applyCausality([first, second], lineIndex)).toEqual({
      kind: 'applied',
      findings: [first, finding('R3-002', 'BLOCKER', 'unknown')],
      downgraded: ['R3-002'],
    });
  });

  it.each([
    ['a pre-existing finding', finding('R3-001', 'BLOCKER', 'pre-existing')],
    ['a base-only finding', finding('R3-001', 'BLOCKER', 'base-only')],
    ['an explicit unknown finding', finding('R3-001', 'BLOCKER', 'unknown')],
    ['a WARNING with a candidate claim', finding('R3-001', 'WARNING', 'introduced')],
    ['a SUGGESTION with a candidate claim', finding('R3-001', 'SUGGESTION', 'worsened')],
    ['a finding without a disposition', finding('R3-001', 'WARNING')],
  ])('leaves %s untouched and never asks the index', (_name, untouched) => {
    expect(applyCausality([untouched], lineIndex)).toEqual({ kind: 'applied', findings: [untouched], downgraded: [] });
    expect(findingSupportsCausality).not.toHaveBeenCalled();
  });

  it('rejects the whole admission instead of downgrading when the evidence is degraded', () => {
    vi.mocked(findingSupportsCausality).mockReturnValueOnce('unsupported').mockReturnValueOnce('degraded');

    expect(
      applyCausality(
        [finding('R3-001', 'BLOCKER', 'introduced'), finding('R3-002', 'BLOCKER', 'introduced')],
        lineIndex,
      ),
    ).toEqual({
      kind: 'rejected',
      reason: 'malformed',
      detail: 'candidate_causality_evidence_degraded: R3-002',
    });
  });

  it('returns an empty applied outcome for no findings', () => {
    expect(applyCausality([], lineIndex)).toEqual({ kind: 'applied', findings: [], downgraded: [] });
  });
});
