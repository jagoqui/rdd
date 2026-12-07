import { reject } from '#review-capture/domain/admission/reject/reject.ts';
import { findUnknownKey } from '#review-capture/domain/lens-result/find-unknown-key/find-unknown-key.ts';
import { isConcreteText } from '#review-capture/domain/lens-result/is-concrete-text/is-concrete-text.ts';
import {
  EVIDENCE_KEY,
  FINDINGS_KEY,
  INSPECTION_KEY,
  LENS_ECHO_PREFIX,
  LENS_KEY,
  RESULT_KEYS,
  SUBJECT_HASH_KEY,
} from '#review-capture/domain/lens-result/lens-result.constants.ts';
import type { LensFinding, LensResult, Parsed } from '#review-capture/domain/lens-result/lens-result.model.ts';
import { parseFinding } from '#review-capture/domain/lens-result/parse-finding/parse-finding.ts';
import { parseInspection } from '#review-capture/domain/lens-result/parse-inspection/parse-inspection.ts';
import { REVIEW_LENSES } from '#review-capture/domain/review-lens/review-lens.constants.ts';
import type { ReviewLens } from '#review-capture/domain/review-lens/review-lens.model.ts';

const SUBJECT_HASH_PATTERN = /^sha256:[0-9a-f]{64}$/;

const readLensEcho = (value: unknown): string | undefined => {
  const text = typeof value === 'string' ? value : '';
  const bare = text.startsWith(LENS_ECHO_PREFIX) ? text.slice(LENS_ECHO_PREFIX.length) : text;
  return REVIEW_LENSES.find((lens) => lens === bare);
};

const parseFindings = (value: unknown, lens: ReviewLens): Parsed<ReadonlyArray<LensFinding>> => {
  if (!Array.isArray(value)) {
    return reject('malformed', 'findings must be an array');
  }
  const findings: Array<LensFinding> = [];
  for (const [index, item] of value.entries()) {
    const finding = parseFinding(item, index, lens);
    if (finding.kind === 'rejected') {
      return finding;
    }
    findings.push(finding.value);
  }
  return { kind: 'parsed', value: findings };
};

const parseEvidence = (value: unknown): ReadonlyArray<string> | undefined => {
  if (!Array.isArray(value) || value.length === 0) {
    return undefined;
  }
  const evidence = value.map((item) => (typeof item === 'string' ? item.trim() : ''));
  return evidence.every(isConcreteText) ? evidence : undefined;
};

export const parseLensResult = (value: Record<string, unknown>, lens: ReviewLens): Parsed<LensResult> => {
  const unknownKey = findUnknownKey(value, RESULT_KEYS);
  if (unknownKey !== undefined) {
    return reject('unknown_field', unknownKey);
  }
  if (value[INSPECTION_KEY] === undefined) {
    return reject('malformed', 'inspection is required');
  }
  const echo = value[LENS_KEY];
  const echoedLens = echo === undefined ? undefined : readLensEcho(echo);
  if (echo !== undefined && echoedLens === undefined) {
    return reject('malformed', 'lens is not a supported lens');
  }
  const subjectHash = value[SUBJECT_HASH_KEY];
  if (subjectHash !== undefined && !(typeof subjectHash === 'string' && SUBJECT_HASH_PATTERN.test(subjectHash))) {
    return reject('malformed', `${SUBJECT_HASH_KEY} is not a sha256 digest`);
  }
  const inspection = parseInspection(value[INSPECTION_KEY]);
  if (inspection.kind === 'rejected') {
    return inspection;
  }
  const echoes = {
    ...(echoedLens === undefined ? {} : { lens: echoedLens }),
    ...(subjectHash === undefined ? {} : { subjectHash }),
  };
  if (inspection.value.status !== 'completed') {
    return { kind: 'parsed', value: { ...echoes, inspection: inspection.value, findings: [], evidence: [] } };
  }
  const findings = parseFindings(value[FINDINGS_KEY], lens);
  if (findings.kind === 'rejected') {
    return findings;
  }
  const evidence = parseEvidence(value[EVIDENCE_KEY]);
  if (evidence === undefined) {
    return reject('malformed', 'evidence must be a non empty array of concrete strings');
  }
  return { kind: 'parsed', value: { ...echoes, inspection: inspection.value, findings: findings.value, evidence } };
};
