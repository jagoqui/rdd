import {
  CURRENT_CONTRACT,
  MINIMUM_CONTRACT_BY_OPERATION,
  SUPPORTED_CONTRACTS,
} from '#shared/domain/contract-registry/contract-registry.constants.ts';

const SUPPORTED: ReadonlyArray<string> = SUPPORTED_CONTRACTS;

/** An absent flag means the current contract. */
export const isSupportedContract = (contract: string | undefined): boolean =>
  contract === undefined || SUPPORTED.includes(contract);

/** Whether the contract the caller negotiated is at least the minimum the operation requires. */
export const contractSupportsOperation = (contract: string | undefined, operation: string): boolean => {
  const minimum = MINIMUM_CONTRACT_BY_OPERATION[operation];
  const negotiated = contract ?? CURRENT_CONTRACT;
  return (
    minimum !== undefined &&
    SUPPORTED.includes(negotiated) &&
    SUPPORTED.indexOf(negotiated) >= SUPPORTED.indexOf(minimum)
  );
};
