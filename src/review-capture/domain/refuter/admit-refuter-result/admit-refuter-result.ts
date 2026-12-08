import { parseRefuterResults } from '#review-capture/domain/refuter/parse-refuter-results/parse-refuter-results.ts';
import {
  PROBE_UNAVAILABLE_NOTE,
  REFUTER_RESULT_HASH_DOMAIN,
} from '#review-capture/domain/refuter/refuter.constants.ts';
import type {
  AdmitRefuterInput,
  RefuterAdmission,
  RefuterVerdict,
} from '#review-capture/domain/refuter/refuter.model.ts';
import { digestText } from '#review-capture/domain/role-prompt/digest-text/digest-text.ts';
import { extractSingleJsonObject } from '#review-capture/domain/role-prompt/extract-single-json-object/extract-single-json-object.ts';
import { hashRoleRequest } from '#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts';
import { rejectRole } from '#review-capture/domain/role-prompt/reject-role/reject-role.ts';

const withProbeNote = ({ findingId, outcome, proofRefs }: RefuterVerdict): RefuterVerdict => ({
  findingId,
  outcome,
  proofRefs: proofRefs.includes(PROBE_UNAVAILABLE_NOTE) ? proofRefs : [...proofRefs, PROBE_UNAVAILABLE_NOTE],
});

const byFindingId = (left: RefuterVerdict, right: RefuterVerdict): number =>
  left.findingId < right.findingId ? -1 : 1;

export const admitRefuterResult = ({ raw, request }: AdmitRefuterInput): RefuterAdmission => {
  const extraction = extractSingleJsonObject(raw);
  if (extraction.kind === 'rejected') {
    return rejectRole(extraction.reason, `the refuter output is ${extraction.reason}`);
  }
  const parsed = parseRefuterResults(extraction.value, request);
  if (parsed.kind === 'rejected') {
    return parsed;
  }
  const verdicts = parsed.verdicts.map((verdict) => withProbeNote(verdict)).sort(byFindingId);
  const value = { requestHash: request.requestHash, results: verdicts };
  return {
    kind: 'admitted',
    verdicts,
    role: {
      role: 'refuter',
      order: 0,
      subjectHash: request.requestHash,
      artifactDigest: digestText(raw),
      resultHash: hashRoleRequest(REFUTER_RESULT_HASH_DOMAIN, value),
      value,
    },
  };
};
