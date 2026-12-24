import {
  CANONICAL_LINEAGE,
  FAILURE_CATALOG,
  FAILURE_CONTINUATIONS,
  FAILURE_SCHEMA_ID,
  MAX_LINEAGE_LENGTH,
  SAFE_DETAIL,
} from '#review-command/domain/failure-envelope/failure-envelope.constants.ts';
import type {
  FailureEnvelope,
  FailureRequest,
} from '#review-command/domain/failure-envelope/failure-envelope.model.ts';
import { CURRENT_CONTRACT } from '#shared/domain/contract-registry/contract-registry.constants.ts';

const describe = (message: string, detail: string | undefined): string =>
  detail !== undefined && SAFE_DETAIL.test(detail) ? `${message} [${detail}].` : `${message}.`;

const isCanonicalLineage = (lineage: string | undefined): lineage is string =>
  lineage !== undefined && lineage.length <= MAX_LINEAGE_LENGTH && CANONICAL_LINEAGE.test(lineage);

// The message is a fixed sentence: error messages carry paths and ids, so they never reach the caller.
export const toFailureEnvelope = ({ operation, code, detail, lineage }: FailureRequest): FailureEnvelope => {
  const { message, ...entry } = FAILURE_CATALOG[code];
  const continuation = FAILURE_CONTINUATIONS.get(code);
  return {
    schema: FAILURE_SCHEMA_ID,
    contract: CURRENT_CONTRACT,
    operation,
    ...entry,
    code,
    message: describe(message, detail),
    ...(isCanonicalLineage(lineage) ? { lineage_id: lineage } : {}),
    ...(continuation === undefined ? {} : { continuation }),
    required_inputs: [],
  };
};
