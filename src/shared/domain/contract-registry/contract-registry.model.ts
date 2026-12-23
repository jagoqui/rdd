import type { SUPPORTED_CONTRACTS } from '#shared/domain/contract-registry/contract-registry.constants.ts';

export type SupportedContract = (typeof SUPPORTED_CONTRACTS)[number];
