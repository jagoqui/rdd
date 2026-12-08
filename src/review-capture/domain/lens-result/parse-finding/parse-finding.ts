import { reject } from '#review-capture/domain/admission/reject/reject.ts';
import { findUnknownKey } from '#review-capture/domain/lens-result/find-unknown-key/find-unknown-key.ts';
import { isConcreteText } from '#review-capture/domain/lens-result/is-concrete-text/is-concrete-text.ts';
import { isRecord } from '#review-capture/domain/lens-result/is-record/is-record.ts';
import {
  ASSIGNED_ID_WIDTH,
  CAUSAL_DISPOSITION_KEY,
  CLAIM_KEY,
  EVIDENCE_CLASS_KEY,
  FINDING_ID_PATTERN,
  FINDING_ID_PREFIXES,
  FINDING_KEYS,
  ID_KEY,
  LOCATION_KEY,
  PROOF_REFS_KEY,
  SEVERE_WIRE_SEVERITIES,
  SEVERITY_KEY,
  WIRE_SEVERITIES,
} from '#review-capture/domain/lens-result/lens-result.constants.ts';
import type { LensFinding, Parsed } from '#review-capture/domain/lens-result/lens-result.model.ts';
import { parseFindingLocation } from '#review-capture/domain/lens-result/parse-finding-location/parse-finding-location.ts';
import {
  CAUSAL_DISPOSITIONS,
  EVIDENCE_CLASSES,
} from '#review-capture/domain/review-finding/review-finding.constants.ts';
import type { ReviewLens } from '#review-capture/domain/review-lens/review-lens.model.ts';

const readProofRefs = (value: unknown): ReadonlyArray<string> | undefined => {
  if (!Array.isArray(value) || value.length === 0) {
    return undefined;
  }
  const refs = value.map((ref) => (typeof ref === 'string' ? ref.trim() : ''));
  return refs.every(isConcreteText) ? refs : undefined;
};

const readId = (value: unknown, index: number, lens: ReviewLens): Parsed<string> => {
  const prefix = FINDING_ID_PREFIXES[lens];
  if (value === undefined) {
    return { kind: 'parsed', value: `${prefix}${String(index + 1).padStart(ASSIGNED_ID_WIDTH, '0')}` };
  }
  if (typeof value !== 'string' || !FINDING_ID_PATTERN.test(value)) {
    return reject('binding_mismatch', `findings[${index}].id does not match the finding id schema`);
  }
  if (!value.startsWith(prefix)) {
    return reject(
      'binding_mismatch',
      `findings[${index}].id is not bound to the lens: expected_prefix=${prefix} received_id=${value}`,
    );
  }
  return { kind: 'parsed', value };
};

export const parseFinding = (value: unknown, index: number, lens: ReviewLens): Parsed<LensFinding> => {
  const at = `findings[${index}]`;
  if (!isRecord(value)) {
    return reject('malformed', `${at} must be an object`);
  }
  const unknownKey = findUnknownKey(value, FINDING_KEYS);
  if (unknownKey !== undefined) {
    return reject('unknown_field', `${at}.${unknownKey}`);
  }
  const id = readId(value[ID_KEY], index, lens);
  if (id.kind === 'rejected') {
    return id;
  }
  const severity = WIRE_SEVERITIES.find((candidate) => candidate === value[SEVERITY_KEY]);
  if (severity === undefined) {
    return reject('malformed', `${at}.severity is not a supported severity`);
  }
  const claim = typeof value[CLAIM_KEY] === 'string' ? value[CLAIM_KEY].trim() : '';
  if (claim === '') {
    return reject('malformed', `${at}.claim must be a non empty string`);
  }
  const location = value[LOCATION_KEY];
  if (typeof location !== 'string') {
    return reject('malformed', `${at}.location must be a string`);
  }
  const proofRefs = readProofRefs(value[PROOF_REFS_KEY]);
  if (proofRefs === undefined) {
    return reject('malformed', `${at}.${PROOF_REFS_KEY} must hold concrete strings`);
  }
  const evidenceClass = EVIDENCE_CLASSES.find((candidate) => candidate === value[EVIDENCE_CLASS_KEY]);
  if (value[EVIDENCE_CLASS_KEY] !== undefined && evidenceClass === undefined) {
    return reject('malformed', `${at}.${EVIDENCE_CLASS_KEY} is not supported`);
  }
  const causalDisposition = CAUSAL_DISPOSITIONS.find((candidate) => candidate === value[CAUSAL_DISPOSITION_KEY]);
  if (value[CAUSAL_DISPOSITION_KEY] !== undefined && causalDisposition === undefined) {
    return reject('malformed', `${at}.${CAUSAL_DISPOSITION_KEY} is not supported`);
  }
  const isSevere = SEVERE_WIRE_SEVERITIES.some((candidate) => candidate === severity);
  if (isSevere && (evidenceClass === undefined || causalDisposition === undefined)) {
    return reject('incomplete', `${at} is severe and requires ${EVIDENCE_CLASS_KEY} and ${CAUSAL_DISPOSITION_KEY}`);
  }
  const span = parseFindingLocation(location);
  if (span.kind === 'invalid') {
    return reject('out_of_scope', `invalid_finding_location: ${at} ${span.reason}`);
  }
  return {
    kind: 'parsed',
    value: {
      id: id.value,
      severity,
      location: span.span,
      claim,
      proofRefs,
      ...(evidenceClass === undefined ? {} : { evidenceClass }),
      ...(causalDisposition === undefined ? {} : { causalDisposition }),
    },
  };
};
