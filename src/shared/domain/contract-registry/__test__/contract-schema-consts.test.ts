import consent from '#consent/domain/consent-envelope/rdd-review-integration-consent-v3.schema.json' with {
  type: 'json',
};
import capabilities from '#review-capabilities/domain/capabilities-wire/rdd-review-capabilities-v2.6.schema.json' with {
  type: 'json',
};
import failure from '#review-command/domain/failure-envelope/rdd-review-integration-failure.schema.json' with {
  type: 'json',
};
import start from '#review-start/domain/start-result/rdd-review-integration-start-v4.schema.json' with { type: 'json' };
import { CURRENT_CONTRACT } from '#shared/domain/contract-registry/contract-registry.constants.ts';

describe('the published schemas that pin the contract id', () => {
  it.each([
    ['consent', consent.properties.contract.const],
    ['capabilities', capabilities.properties.contract.const],
    ['failure', failure.properties.contract.const],
  ])('%s pins the current contract', (_name, pinned) => {
    expect(pinned).toBe(CURRENT_CONTRACT);
  });

  it('start pins the current contract', () => {
    expect(JSON.stringify(start)).toContain(`"const":"${CURRENT_CONTRACT}"`);
  });
});
