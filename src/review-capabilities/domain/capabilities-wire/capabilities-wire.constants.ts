import { CURRENT_CONTRACT } from '#shared/domain/contract-registry/contract-registry.constants.ts';
export const CAPABILITIES_SCHEMA_ID = 'rdd.review-integration.capabilities/v2.6';

export const CAPABILITIES_CONTRACT_ID = CURRENT_CONTRACT;

export const CAPABILITIES_PROTOCOL = { major: 2, minor: 6 } as const;

export const EXECUTABLE_EVIDENCE = 'self-reported';

export const EXECUTABLE_VERIFICATION = 'compare-with-published-manifest';

export const OPERATIONS = ['review.capabilities', 'review.repair', 'review.start', 'review.status', 'review.validate'];

export const GATES = ['post-apply', 'pre-commit', 'pre-push', 'pre-pr', 'release'];

export const PROJECTIONS = ['staged', 'workspace'];

export const ADVERTISED_SCHEMAS = [
  'rdd.review-integration.capabilities/v2.6',
  'rdd.review-integration.consent/v3',
  'rdd.review-integration.failure/v2',
  'rdd.review-integration.start/v4',
  'rdd.review-intended-untracked-selection/v1',
  'https://rdd.local/schema/review/refuter/v1',
  'https://rdd.local/schema/review/reviewer/v1',
  'https://rdd.local/schema/review/validator/v1',
];

export const COMPATIBILITY = {
  minimum_protocol_major: 2,
  maximum_protocol_major: 2,
  additive_minor_policy: 'optional-fields-only',
  unknown_mandatory: 'reject',
  unknown_optional: 'ignore',
  modes: ['compact-v2'],
} as const;
