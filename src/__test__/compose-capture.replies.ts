import {
  CAUSAL_DISPOSITION_KEY,
  EVIDENCE_CLASS_KEY,
  FINDINGS_KEY,
  INSPECTION_KEY,
  PROOF_REFS_KEY,
  SUBJECT_HASH_KEY,
} from '#review-capture/domain/lens-result/lens-result.constants.ts';
import {
  FINDING_ID_KEY,
  OUTCOME_KEY,
  PROOF_REFS_KEY as REFUTER_PROOF_REFS_KEY,
  REFUTER_REQUEST_HASH_KEY,
  RESULTS_KEY,
} from '#review-capture/domain/refuter/refuter.constants.ts';
import {
  CORRECTION_REGRESSION_KEY,
  CORRECTION_TARGET_IDENTITY_KEY,
  EVIDENCE_KEY,
  FOLLOW_UPS_KEY,
  ORIGINAL_CRITERIA_KEY,
  PASSED_KEY,
  TARGETED_VALIDATION_REQUEST_HASH_KEY,
} from '#review-capture/domain/validator/validator.constants.ts';

const HASH = /"request_hash":"(sha256:[0-9a-f]{64})"/u;
const TARGET = /"correction_target_identity":"(sha256:[0-9a-f]{64})"/u;
const FINDING = /"finding_id":"([^"]+)"/u;

export const promptOf = (body: string): string => {
  const messages = Reflect.get(JSON.parse(body), 'messages');
  return String(Reflect.get(messages[0], 'content'));
};

const captured = (pattern: RegExp, text: string): string => {
  const found = pattern.exec(text)?.[1];
  if (found === undefined) {
    throw new TypeError(`the prompt does not carry ${pattern.source}`);
  }
  return found;
};

export const blockerResult = (lens: string, subjectHash: string): string =>
  JSON.stringify({
    [INSPECTION_KEY]: { status: 'completed', paths: ['src/a.ts'] },
    [FINDINGS_KEY]: [
      {
        location: 'src/a.ts:1',
        severity: 'BLOCKER',
        claim: 'the constant changed and nothing proves the callers still hold',
        [PROOF_REFS_KEY]: ['diff: src/a.ts:1'],
        [EVIDENCE_CLASS_KEY]: 'deterministic',
        [CAUSAL_DISPOSITION_KEY]: 'introduced',
      },
    ],
    evidence: ['inspection: src/a.ts:1 reviewed against the frozen patch'],
    lens,
    [SUBJECT_HASH_KEY]: subjectHash,
  });

export const refuterResult = (prompt: string): string =>
  JSON.stringify({
    [REFUTER_REQUEST_HASH_KEY]: captured(HASH, prompt),
    [RESULTS_KEY]: [
      {
        [FINDING_ID_KEY]: captured(FINDING, prompt),
        [OUTCOME_KEY]: 'corroborated',
        [REFUTER_PROOF_REFS_KEY]: ['diff: src/a.ts:1'],
      },
    ],
  });

export const validatorResult = (prompt: string, outcome: 'passed' | 'failed'): string =>
  JSON.stringify({
    [TARGETED_VALIDATION_REQUEST_HASH_KEY]: captured(HASH, prompt),
    [CORRECTION_TARGET_IDENTITY_KEY]: captured(TARGET, prompt),
    [ORIGINAL_CRITERIA_KEY]: {
      [PASSED_KEY]: outcome === 'passed',
      [EVIDENCE_KEY]: ['src/a.ts:1 now holds the invariant'],
    },
    [CORRECTION_REGRESSION_KEY]: { [PASSED_KEY]: true, [EVIDENCE_KEY]: ['no other caller changed behavior'] },
    [FOLLOW_UPS_KEY]: [],
  });
