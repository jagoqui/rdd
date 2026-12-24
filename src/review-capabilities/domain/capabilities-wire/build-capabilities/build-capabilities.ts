import type { CapabilitiesDeclaration } from '#review-capabilities/domain/capabilities-declaration/capabilities-declaration.model.ts';
import {
  ADVERTISED_SCHEMAS,
  CAPABILITIES_CONTRACT_ID,
  CAPABILITIES_PROTOCOL,
  CAPABILITIES_SCHEMA_ID,
  COMPATIBILITY,
  EXECUTABLE_EVIDENCE,
  EXECUTABLE_VERIFICATION,
  GATES,
  OPERATIONS,
  PROJECTIONS,
} from '#review-capabilities/domain/capabilities-wire/capabilities-wire.constants.ts';
import type { CapabilitiesWire } from '#review-capabilities/domain/capabilities-wire/capabilities-wire.model.ts';
import {
  MANDATORY_FEATURES,
  OPTIONAL_FEATURES,
} from '#review-capabilities/domain/feature-catalog/feature-catalog.constants.ts';
import { SUPPORTED_CONTRACTS } from '#shared/domain/contract-registry/contract-registry.constants.ts';

export const buildCapabilities = (declaration: CapabilitiesDeclaration): CapabilitiesWire => ({
  schema: CAPABILITIES_SCHEMA_ID,
  contract: CAPABILITIES_CONTRACT_ID,
  protocol: CAPABILITIES_PROTOCOL,
  package: {
    name: declaration.packageName,
    version: declaration.packageVersion,
    release_channel: declaration.releaseChannel,
  },
  build: { id: declaration.buildId },
  executable: {
    sha256: declaration.executableSha256,
    evidence: EXECUTABLE_EVIDENCE,
    verification: EXECUTABLE_VERIFICATION,
  },
  operations: OPERATIONS,
  gates: GATES,
  projections: PROJECTIONS,
  schemas: ADVERTISED_SCHEMAS,
  features: { mandatory: MANDATORY_FEATURES, optional: OPTIONAL_FEATURES },
  compatibility: COMPATIBILITY,
  reviewer_backends: [
    {
      id: declaration.reviewerBackend.id,
      credential: declaration.reviewerBackend.credentialConfigured ? 'configured' : 'missing',
      sampling_required: false,
      roots_required: false,
      elicitation_required: false,
    },
  ],
  consent_channel: declaration.consentChannel,
  supported_contracts: SUPPORTED_CONTRACTS,
});
