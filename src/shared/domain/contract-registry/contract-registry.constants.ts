export const CONTRACT_V2 = 'rdd.review-integration/v2';

/** Every contract this server answers, oldest first. A new version is appended here and nowhere else. */
export const SUPPORTED_CONTRACTS = [CONTRACT_V2] as const;

/** The contract the server speaks and stamps on every envelope it emits. */
export const CURRENT_CONTRACT = CONTRACT_V2;

/** The oldest contract that offers each operation. Every operation today starts at v2. */
export const MINIMUM_CONTRACT_BY_OPERATION: Readonly<Record<string, string>> = {
  'review.capabilities': CONTRACT_V2,
  'review.repair': CONTRACT_V2,
  'review.start': CONTRACT_V2,
  'review.status': CONTRACT_V2,
  'review.validate': CONTRACT_V2,
};
