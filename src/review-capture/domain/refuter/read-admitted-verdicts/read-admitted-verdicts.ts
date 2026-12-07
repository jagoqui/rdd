import { ADMITTED_RESULTS_KEY, REFUTER_OUTCOMES } from '#review-capture/domain/refuter/refuter.constants.ts';
import type { RefuterVerdict } from '#review-capture/domain/refuter/refuter.model.ts';
import { isPlainRecord } from '#review-capture/domain/role-prompt/is-plain-record/is-plain-record.ts';

const readVerdict = (entry: unknown): RefuterVerdict | undefined => {
  if (!isPlainRecord(entry)) {
    return undefined;
  }
  const { findingId, outcome, proofRefs } = entry;
  const known = REFUTER_OUTCOMES.find((candidate) => candidate === outcome);
  return typeof findingId === 'string' && known !== undefined && Array.isArray(proofRefs)
    ? { findingId, outcome: known, proofRefs: proofRefs.filter((ref) => typeof ref === 'string') }
    : undefined;
};

export const readAdmittedVerdicts = (value: Record<string, unknown>): ReadonlyArray<RefuterVerdict> | undefined => {
  const results = value[ADMITTED_RESULTS_KEY];
  if (!Array.isArray(results)) {
    return undefined;
  }
  const verdicts = results.map((entry) => readVerdict(entry));
  return verdicts.every((verdict) => verdict !== undefined) ? verdicts : undefined;
};
