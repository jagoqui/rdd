import { isSupportedContract } from '#review-capabilities/domain/contract-flag/is-supported-contract/is-supported-contract.ts';
import type { VerbResult } from '#review-command/application/ports/verb-handlers.port.ts';
import type {
  FailureOperation,
  RefusalFailureRequest,
} from '#review-command/domain/failure-envelope/failure-envelope.model.ts';
import { toRefusalFailure } from '#review-command/domain/failure-envelope/to-refusal-failure/to-refusal-failure.ts';
import type { CommandFlags } from '#review-command/domain/parse-command/parse-command.model.ts';

export const completed = (body: object): VerbResult => ({ isError: false, body });

export const failed = (request: RefusalFailureRequest): VerbResult => ({
  isError: true,
  body: toRefusalFailure(request),
});

interface Refusal {
  readonly reason: string;
  readonly field?: string;
}

export const refused = (operation: FailureOperation, { reason, field }: Refusal, lineage?: string): VerbResult =>
  failed({
    operation,
    reason,
    ...(field === undefined ? {} : { field }),
    ...(lineage === undefined ? {} : { lineage }),
  });

export const requestInvalid = (operation: FailureOperation, field: string): VerbResult =>
  failed({ operation, reason: 'request_invalid', field });

export const contractRefusal = (operation: FailureOperation, { contract }: CommandFlags): VerbResult | undefined =>
  isSupportedContract(contract) ? undefined : failed({ operation, reason: 'contract_unsupported', field: 'contract' });
