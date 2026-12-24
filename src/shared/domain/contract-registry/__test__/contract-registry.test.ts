import {
  CURRENT_CONTRACT,
  MINIMUM_CONTRACT_BY_OPERATION,
  SUPPORTED_CONTRACTS,
} from '#shared/domain/contract-registry/contract-registry.constants.ts';
import { contractSupportsOperation, isSupportedContract } from '#shared/domain/contract-registry/contract-registry.ts';

describe('the contract registry', () => {
  it('lists the v2 contract as the only supported one and as the current one', () => {
    expect(SUPPORTED_CONTRACTS).toEqual(['rdd.review-integration/v2']);
    expect(CURRENT_CONTRACT).toBe('rdd.review-integration/v2');
  });

  it('accepts a listed contract and an absent flag, and refuses anything else', () => {
    expect(isSupportedContract('rdd.review-integration/v2')).toBe(true);
    expect(isSupportedContract(undefined)).toBe(true);
    expect(isSupportedContract('rdd.review-integration/v1')).toBe(false);
    expect(isSupportedContract(' rdd.review-integration/v2')).toBe(false);
  });

  it('requires a minimum contract for every operation the server advertises', () => {
    expect(Object.keys(MINIMUM_CONTRACT_BY_OPERATION).sort()).toEqual([
      'review.capabilities',
      'review.repair',
      'review.start',
      'review.status',
      'review.validate',
    ]);
    for (const minimum of Object.values(MINIMUM_CONTRACT_BY_OPERATION)) {
      expect(SUPPORTED_CONTRACTS).toContain(minimum);
    }
  });

  it('lets a contract call an operation whose minimum it meets', () => {
    expect(contractSupportsOperation('rdd.review-integration/v2', 'review.start')).toBe(true);
    expect(contractSupportsOperation(undefined, 'review.start')).toBe(true);
    expect(contractSupportsOperation('rdd.review-integration/v1', 'review.start')).toBe(false);
    expect(contractSupportsOperation('rdd.review-integration/v2', 'review.unknown')).toBe(false);
  });
});
