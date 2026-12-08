import { checkRefuterCoverage } from '#review-capture/domain/refuter/check-refuter-coverage/check-refuter-coverage.ts';
import { parseRefuterVerdict } from '#review-capture/domain/refuter/parse-refuter-verdict/parse-refuter-verdict.ts';
import {
  REFUTER_REQUEST_HASH_KEY,
  REFUTER_RESULT_KEYS,
  RESULTS_KEY,
} from '#review-capture/domain/refuter/refuter.constants.ts';
import type { RefuterParse, RefuterRequest, RefuterVerdict } from '#review-capture/domain/refuter/refuter.model.ts';
import { hasOnlyKeys } from '#review-capture/domain/role-prompt/has-only-keys/has-only-keys.ts';
import { rejectRole } from '#review-capture/domain/role-prompt/reject-role/reject-role.ts';

export const parseRefuterResults = (value: Record<string, unknown>, request: RefuterRequest): RefuterParse => {
  if (!hasOnlyKeys(value, REFUTER_RESULT_KEYS)) {
    return rejectRole('unknown_field', 'the refuter result carries a field outside the contract');
  }
  const hash = value[REFUTER_REQUEST_HASH_KEY];
  const results = value[RESULTS_KEY];
  if (typeof hash !== 'string') {
    return rejectRole('malformed', 'the refuter result has no refuter_request_hash');
  }
  if (hash !== request.requestHash) {
    return rejectRole('binding_mismatch', 'the refuter result does not echo the issued request hash');
  }
  if (!Array.isArray(results)) {
    return rejectRole('malformed', 'the refuter results are not a list');
  }
  const verdicts: Array<RefuterVerdict> = [];
  for (const result of results) {
    const parsed = parseRefuterVerdict(result);
    if (parsed.kind === 'rejected') {
      return parsed;
    }
    verdicts.push(parsed.verdict);
  }
  const uncovered = checkRefuterCoverage(
    verdicts,
    request.claims.map(({ id }) => id),
  );
  return uncovered ?? { kind: 'parsed', verdicts };
};
