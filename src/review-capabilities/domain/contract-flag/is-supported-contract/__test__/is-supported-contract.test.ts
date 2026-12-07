import { isSupportedContract } from '#review-capabilities/domain/contract-flag/is-supported-contract/is-supported-contract.ts';

describe('isSupportedContract', () => {
  it('accepts the v2 contract and an absent flag', () => {
    expect(isSupportedContract('rdd.review-integration/v2')).toBe(true);
    expect(isSupportedContract(undefined)).toBe(true);
  });

  it.each(['rdd.review-integration/v1', 'rdd.review-integration/v3', '', ' rdd.review-integration/v2'])(
    'refuses %j',
    (contract) => {
      expect(isSupportedContract(contract)).toBe(false);
    },
  );
});
