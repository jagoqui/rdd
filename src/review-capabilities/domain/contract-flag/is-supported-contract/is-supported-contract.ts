import { CAPABILITIES_CONTRACT_ID } from '#review-capabilities/domain/capabilities-wire/capabilities-wire.constants.ts';

export const isSupportedContract = (contract: string | undefined): boolean =>
  contract === undefined || contract === CAPABILITIES_CONTRACT_ID;
