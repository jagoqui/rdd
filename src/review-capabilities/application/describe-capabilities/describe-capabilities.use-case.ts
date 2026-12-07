import type {
  CapabilitiesOutcome,
  CapabilitiesRequest,
} from '#review-capabilities/application/describe-capabilities/describe-capabilities.model.ts';
import type { CapabilitiesPorts } from '#review-capabilities/application/ports/capabilities-ports.port.ts';
import { buildCapabilities } from '#review-capabilities/domain/capabilities-wire/build-capabilities/build-capabilities.ts';
import { isSupportedContract } from '#review-capabilities/domain/contract-flag/is-supported-contract/is-supported-contract.ts';

export const describeCapabilities = async (
  { declaration }: CapabilitiesPorts,
  { contract }: CapabilitiesRequest,
): Promise<CapabilitiesOutcome> =>
  isSupportedContract(contract)
    ? { kind: 'described', wire: buildCapabilities(await declaration.read()) }
    : { kind: 'refused', reason: 'contract_unsupported' };
