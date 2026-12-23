import type {
  CollectReasonCode,
  ExecuteReasonCode,
  RefusalReasonCode,
  StopReasonCode,
} from '#review-start/domain/start-result/start-result.model.ts';

export const STOP_DESCRIPTIONS: Readonly<Record<StopReasonCode, string>> = {
  rdd_disabled: 'RDD is turned off for this repository; enable it and ask again.',
  target_already_acknowledged:
    'This exact target was already acknowledged; no further review is required. Changed targets remain eligible.',
  acknowledged_predecessor_passive_delta:
    'This committed range only adds passive content to an acknowledged candidate; no review is required.',
  acknowledged_boundary_reaches_head: 'The reviewed boundary already reaches HEAD; nothing unreviewed remains.',
  transaction_already_bound:
    'An active review already exists for this worktree and target with a different selection; continue it instead.',
  lineage_unknown: 'No review record exists for this lineage.',
  revision_stale: 'The review record changed since this revision; query the status again.',
  target_mismatch: 'The target evidence does not match the target frozen by this review.',
  reviewer_backend_unavailable:
    'No reviewer backend is usable; configure the provider endpoint, the models and the credential, then ask again.',
  mirror_stale:
    'The workspace mirror is behind the worktree and no sync arrived; nothing was frozen. Sync the mirror and ask again.',
  lens_context_budget_exceeded:
    'The candidate is too large for one reviewer prompt and its context cannot be truncated; review a smaller candidate.',
  correction_context_budget_exceeded:
    'The corrected candidate and the recorded findings do not fit one validator prompt; review a smaller candidate.',
  correction_request_unavailable:
    'No correction request can be built from this review; report the defect with the lineage.',
  corrected_candidate_unavailable:
    'The corrected candidate cannot be read; change the candidate, then query the status again.',
  unachievable_lens_slot:
    'A selected reviewer slot was reported unachievable; reduce the candidate scope and start a new review.',
  captured_artifacts_unverifiable:
    'A captured reviewer artifact failed verification; ask a maintainer to inspect this review.',
  native_stop_required: 'This review has no continuation inside this lineage; stop and ask a maintainer to inspect it.',
  manual_intervention_required:
    'This review state has no automatic continuation; ask a maintainer to inspect or retire the lineage.',
};

export const REFUSAL_DESCRIPTIONS: Readonly<Record<RefusalReasonCode, string>> = {
  escalation_unpaired: 'Pass the escalation item and its reason together, or neither.',
  escalation_item_invalid: 'The escalation item must be an integer from 1 to 6.',
  escalation_reason_invalid: 'The escalation reason must be one non-empty line of at most 500 bytes.',
  base_ref_unresolvable: 'The base ref does not resolve to a commit.',
  worktree_dirty_without_committed_only: 'The worktree has uncommitted changes; pass the committed-only flag.',
  untracked_inventory_undeclared:
    'The worktree holds untracked files; declare them with the untracked scope, the expected inventory and the intended paths.',
  stale_untracked_inventory: 'The untracked files changed since the inventory was read; read it again.',
  intended_untracked_ineligible: 'An intended untracked path is not in the current untracked inventory.',
  untracked_scope_undiscoverable:
    'The untracked files cannot be listed: a directory holds another repository or a path is not canonical.',
  no_pending_changes: 'There are no pending changes to review.',
  lens_selection_unpaired: 'Pass the lenses and the lenses reason together, or neither.',
  lens_focus_conflict: 'The focus cannot be combined with an explicit lens selection.',
  lens_unknown: 'A named lens does not exist.',
  lens_repeated: 'A lens was named more than once.',
  lens_reason_invalid: 'The lenses reason must be one non-empty line of at most 500 bytes.',
  lenses_on_passive: 'A passive change selects no lenses.',
  focus_unknown: 'The focus is not a known lens.',
  stale_target_identity: 'The candidate changed since the target evidence was issued; run the status again.',
  target_evidence_invalid: 'The target evidence is malformed.',
};

export const EXECUTE_DESCRIPTIONS: Readonly<Record<ExecuteReasonCode, string>> = {
  fresh_target_ready: 'The target is unreviewed and ready for the initial review start.',
  review_status_required: 'Ask the status again to learn the next step of this review.',
  approved_acknowledgement_required: 'The review is approved; acknowledging it burns its authority.',
};

export const COLLECT_DESCRIPTIONS: Readonly<Record<CollectReasonCode, string>> = {
  reviewer_results_required: 'Reviewer results are required for the current revision.',
  provider_refuter_required: 'A refuter result is required for the severe findings of this revision.',
  correction_plan_required: 'A correction plan is required to resolve the review findings.',
  targeted_validation_required: 'A targeted validation run is required for the correction plan.',
  intended_untracked_selection_required:
    'The worktree holds untracked files: choose which of them belong to the candidate, or exclude them all.',
  targeted_validation_inconclusive_recapture_required:
    'The targeted validation produced no verdict and consumed no correction attempt; restore validator access to the frozen candidate and capture it again.',
};
