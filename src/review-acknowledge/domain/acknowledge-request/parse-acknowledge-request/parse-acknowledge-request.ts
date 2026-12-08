import {
  ACKNOWLEDGEMENT_TOKEN,
  LINEAGE_ID,
  MAX_LINEAGE_BYTES,
  SHA256_IDENTITY,
} from '#review-acknowledge/domain/acknowledge-request/acknowledge-request.constants.ts';
import type {
  AcknowledgeField,
  ParsedAcknowledgeRequest,
  RawAcknowledgeRequest,
} from '#review-acknowledge/domain/acknowledge-request/acknowledge-request.model.ts';

const invalid = (field: AcknowledgeField): ParsedAcknowledgeRequest => ({ kind: 'invalid', field });

export const parseAcknowledgeRequest = ({
  lineage,
  target,
  expectedRevision,
  token,
}: RawAcknowledgeRequest): ParsedAcknowledgeRequest => {
  if (lineage === undefined || lineage.length > MAX_LINEAGE_BYTES || !LINEAGE_ID.test(lineage)) {
    return invalid('lineage');
  }
  if (target === undefined || !SHA256_IDENTITY.test(target)) {
    return invalid('target');
  }
  if (expectedRevision === undefined || !SHA256_IDENTITY.test(expectedRevision)) {
    return invalid('expected-revision');
  }
  if (token === undefined || !ACKNOWLEDGEMENT_TOKEN.test(token)) {
    return invalid('token');
  }
  return { kind: 'valid', request: { lineage, target, expectedRevision, token } };
};
