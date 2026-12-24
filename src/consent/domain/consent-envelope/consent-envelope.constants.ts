import { CURRENT_CONTRACT } from '#shared/domain/contract-registry/contract-registry.constants.ts';
export const CONSENT_SCHEMA_ID = 'rdd.review-integration.consent/v3';

export const CONSENT_CONTRACT_ID = CURRENT_CONTRACT;

export const START_OPERATION = 'review.start';

export const CONSENT_ARGUMENT = 'consent';

export const OFF_PATH_OPERATION = 'review.mode';

export const OFF_PATH_ARGUMENTS = [
  { name: 'action', value: 'disable' },
  { name: 'scope', value: 'clone' },
] as const;

export const SIGNAL_DETAIL_PATTERN = /^signal: (\w+)$/u;

export const SECURITY_SIGNALS: ReadonlyArray<string> = [
  'auth',
  'security',
  'payments',
  'permissions',
  'dangerous_sink',
];

export const EXECUTION_SIGNALS: ReadonlyArray<string> = ['shell_process'];
