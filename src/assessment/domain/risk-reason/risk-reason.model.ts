export const RISK_SIGNALS = [
  'auth',
  'security',
  'payments',
  'permissions',
  'shell_process',
  'dangerous_sink',
  'agent_escalation',
] as const;

export type RiskSignal = (typeof RISK_SIGNALS)[number];

export const RISK_REASON_CODES = [
  'hot_path',
  'service_token',
  'shell_source',
  'process_boundary',
  'dangerous_sink',
  'process_scan_limit',
  'executable_mode',
  'non_executable_only',
  'configuration_change',
  'executable_change',
  'empty_content',
  'agent_escalation',
  'unassessable',
] as const;

export type RiskReasonCode = (typeof RISK_REASON_CODES)[number];

// Evidence behind a risk tier. A reason with a `signal` makes the tier high; one without leaves it medium or passive.
export interface RiskReason {
  readonly code: RiskReasonCode;
  readonly signal?: RiskSignal;
  readonly path?: string;
}
