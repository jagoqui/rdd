import type { Feature } from '#review-capabilities/domain/feature-catalog/feature-catalog.model.ts';

const on = (name: string, requires: ReadonlyArray<string> = []): Feature => ({ name, supported: true, requires });

const off = (name: string, requires: ReadonlyArray<string> = []): Feature => ({ name, supported: false, requires });

export const MANDATORY_FEATURES: ReadonlyArray<Feature> = [
  on('compact_v2_authority'),
  on('immutable_snapshot'),
  on('repository_independent_capabilities'),
  on('restart_safe_projection', ['target_scoped_status']),
  on('target_scoped_status', ['repository_independent_capabilities']),
  on('uniform_failure_envelope', ['repository_independent_capabilities']),
];

export const OPTIONAL_FEATURES: ReadonlyArray<Feature> = [
  off('base_ref_workspace_overlay', ['immutable_snapshot', 'restart_safe_projection']),
  off('bounded_process_waits', ['uniform_failure_envelope']),
  off('classified_authority_repair', ['native_next_transition', 'uniform_failure_envelope']),
  on('native_frozen_candidate_context', ['immutable_snapshot']),
  off('native_low_risk_verification', ['compact_v2_authority']),
  on('native_next_transition', ['target_scoped_status']),
  off('opaque_repository_context', ['compact_v2_authority', 'native_next_transition']),
  off('provider_artifact_admission', [
    'compact_v2_authority',
    'native_frozen_candidate_context',
    'opaque_repository_context',
  ]),
  off('provider_bound_native_git_context', [
    'native_frozen_candidate_context',
    'opaque_repository_context',
    'provider_artifact_admission',
  ]),
  off('provider_submission_descriptors', [
    'native_next_transition',
    'opaque_repository_context',
    'provider_targeted_validation_request',
  ]),
  off('provider_targeted_validation_request', ['compact_v2_authority', 'native_next_transition']),
  off('recovered_correction_evidence', ['compact_v2_authority', 'provider_targeted_validation_request']),
  on('risk_reasons', ['repository_independent_capabilities']),
  off('scope_change_diagnostics', ['uniform_failure_envelope']),
  on('start_agent_escalation', ['risk_reasons']),
  on('start_lens_selection', ['start_options_preflight']),
  on('start_options_preflight', ['native_next_transition', 'start_agent_escalation']),
  off('start_request_context', ['compact_v2_authority']),
  off('validating_result_reopen', ['compact_v2_authority', 'provider_artifact_admission']),
];
