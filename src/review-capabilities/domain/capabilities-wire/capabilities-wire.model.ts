import type {
  ConsentChannel,
  ReleaseChannel,
} from '#review-capabilities/domain/capabilities-declaration/capabilities-declaration.model.ts';
import type { Feature } from '#review-capabilities/domain/feature-catalog/feature-catalog.model.ts';
import type { CURRENT_CONTRACT } from '#shared/domain/contract-registry/contract-registry.constants.ts';

export interface ReviewerBackendWire {
  readonly id: 'llm-api';
  readonly credential: 'configured' | 'missing';
  readonly sampling_required: false;
  readonly roots_required: false;
  readonly elicitation_required: false;
}

export interface CapabilitiesWire {
  readonly schema: 'rdd.review-integration.capabilities/v2.6';
  readonly contract: typeof CURRENT_CONTRACT;
  readonly protocol: { readonly major: 2; readonly minor: 6 };
  readonly package: {
    readonly name: string;
    readonly version: string;
    readonly release_channel: ReleaseChannel;
  };
  readonly build: { readonly id: string };
  readonly executable: {
    readonly sha256: string;
    readonly evidence: 'self-reported';
    readonly verification: 'compare-with-published-manifest';
  };
  readonly operations: ReadonlyArray<string>;
  readonly gates: ReadonlyArray<string>;
  readonly projections: ReadonlyArray<string>;
  readonly schemas: ReadonlyArray<string>;
  readonly features: {
    readonly mandatory: ReadonlyArray<Feature>;
    readonly optional: ReadonlyArray<Feature>;
  };
  readonly compatibility: {
    readonly minimum_protocol_major: 2;
    readonly maximum_protocol_major: 2;
    readonly additive_minor_policy: 'optional-fields-only';
    readonly unknown_mandatory: 'reject';
    readonly unknown_optional: 'ignore';
    readonly modes: ReadonlyArray<'compact-v2'>;
  };
  readonly reviewer_backends: ReadonlyArray<ReviewerBackendWire>;
  readonly consent_channel: ConsentChannel;
  readonly supported_contracts: ReadonlyArray<string>;
}
