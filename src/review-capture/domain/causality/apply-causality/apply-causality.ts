import { reject } from '#review-capture/domain/admission/reject/reject.ts';
import type { CausalityOutcome } from '#review-capture/domain/causality/causality.model.ts';
import { findingSupportsCausality } from '#review-capture/domain/causality/finding-supports-causality/finding-supports-causality.ts';
import type { ChangedLineIndex } from '#review-capture/domain/changed-line/changed-line.model.ts';
import { SEVERE_WIRE_SEVERITIES } from '#review-capture/domain/lens-result/lens-result.constants.ts';
import type { LensFinding } from '#review-capture/domain/lens-result/lens-result.model.ts';
import { CANDIDATE_CAUSAL_DISPOSITIONS } from '#review-capture/domain/review-finding/review-finding.constants.ts';

const claimsCandidateCausality = ({ severity, causalDisposition }: LensFinding): boolean =>
  SEVERE_WIRE_SEVERITIES.some((severe) => severe === severity) &&
  CANDIDATE_CAUSAL_DISPOSITIONS.some((claim) => claim === causalDisposition);

export const applyCausality = (findings: ReadonlyArray<LensFinding>, index: ChangedLineIndex): CausalityOutcome => {
  const applied: Array<LensFinding> = [];
  const downgraded: Array<string> = [];
  for (const finding of findings) {
    const support = claimsCandidateCausality(finding) ? findingSupportsCausality(finding, index) : 'supported';
    if (support === 'degraded') {
      return reject('malformed', `candidate_causality_evidence_degraded: ${finding.id}`);
    }
    if (support === 'unsupported') {
      downgraded.push(finding.id);
    }
    applied.push(support === 'unsupported' ? { ...finding, causalDisposition: 'unknown' } : finding);
  }
  return { kind: 'applied', findings: applied, downgraded };
};
