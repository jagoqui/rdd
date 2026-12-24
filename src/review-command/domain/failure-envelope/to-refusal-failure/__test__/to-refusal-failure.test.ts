import { Ajv2020 } from 'ajv/dist/2020.js';

import {
  FAILURE_CATALOG,
  REFUSAL_REASONS,
} from '#review-command/domain/failure-envelope/failure-envelope.constants.ts';
import schema from '#review-command/domain/failure-envelope/rdd-review-integration-failure.schema.json' with {
  type: 'json',
};
import { toRefusalFailure } from '#review-command/domain/failure-envelope/to-refusal-failure/to-refusal-failure.ts';

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);

const USE_CASE_REASONS = [
  'escalation_unpaired',
  'escalation_item_invalid',
  'escalation_reason_invalid',
  'base_ref_unresolvable',
  'worktree_dirty_without_committed_only',
  'untracked_inventory_undeclared',
  'stale_untracked_inventory',
  'intended_untracked_ineligible',
  'untracked_scope_undiscoverable',
  'no_pending_changes',
  'lens_selection_unpaired',
  'lens_focus_conflict',
  'lens_unknown',
  'lens_repeated',
  'lens_reason_invalid',
  'lenses_on_passive',
  'focus_unknown',
  'stale_target_identity',
  'target_evidence_invalid',
  'clone_mode_unavailable',
  'clone_mode_revision_mismatch',
  'clone_mode_generation_exhausted',
  'rdd_disabled',
  'global_mode_set_by_environment',
  'request_invalid',
  'authority_absent',
  'revision_stale',
  'state_not_approved',
  'target_mismatch',
  'acknowledgement_missing',
  'token_mismatch',
  'not_pristine',
  'authorization_mismatch',
  'authority_present',
  'residue_unsupported',
  'state_ineligible',
  'lens_not_admitted',
  'lineage_not_repairable',
  'plan_not_derivable',
  'plan_stale',
  'lineage_not_recoverable',
  'recovery_scope_unchanged',
  'predecessor_already_recovered',
  'successor_occupied',
  'root_unavailable',
  'repository_name_collision',
  'repository_unknown',
  'root_escape',
  'gate_invalid',
  'contract_unsupported',
  'workspace_unavailable',
];

describe('toRefusalFailure', () => {
  it('knows every refusal reason the use cases can answer', () => {
    expect([...REFUSAL_REASONS].toSorted()).toEqual([...USE_CASE_REASONS].toSorted());
  });

  it.each(USE_CASE_REASONS)('answers %s with its own catalog entry and a schema-valid envelope', (reason) => {
    const envelope = toRefusalFailure({ operation: 'review.assess', reason });

    expect(validate(envelope), JSON.stringify(validate.errors)).toBe(true);
    expect(envelope).toMatchObject({ code: reason, operation: 'review.assess', required_inputs: [] });
    expect(Object.keys(FAILURE_CATALOG)).toContain(reason);
  });

  it('keeps every refusal message a fixed one-line sentence', () => {
    for (const reason of USE_CASE_REASONS) {
      const { message } = toRefusalFailure({ operation: 'review.assess', reason });

      expect(message).toMatch(/^[A-Z][^\r\n]{10,200}\.$/u);
    }
  });

  it('names a safe field after the message and leaves an unsafe one out', () => {
    expect(toRefusalFailure({ operation: 'review.start', reason: 'request_invalid', field: 'consent' }).message).toBe(
      'A request field is missing or not valid [consent].',
    );
    expect(toRefusalFailure({ operation: 'review.start', reason: 'request_invalid', field: 'a b/../c' }).message).toBe(
      'A request field is missing or not valid.',
    );
  });

  it('carries the lineage the caller named when it is canonical', () => {
    expect(
      toRefusalFailure({ operation: 'review.invalidate', reason: 'authority_absent', lineage: 'review-a' }),
    ).toMatchObject({ lineage_id: 'review-a' });
    expect(
      toRefusalFailure({ operation: 'review.invalidate', reason: 'authority_absent', lineage: 'Not Canonical' }),
    ).not.toHaveProperty('lineage_id');
  });

  it('tells the caller to correct the request for a malformed input and to stop for a disabled mode', () => {
    expect(toRefusalFailure({ operation: 'review.assess', reason: 'lens_unknown' })).toMatchObject({
      next_action: 'correct_request',
      mutation_outcome: 'not_started',
    });
    expect(toRefusalFailure({ operation: 'review.start', reason: 'rdd_disabled' })).toMatchObject({
      next_action: 'stop',
    });
  });

  it('asks for a fresh status when the record or the target moved', () => {
    for (const reason of ['revision_stale', 'stale_target_identity', 'authority_absent', 'state_not_approved']) {
      expect(toRefusalFailure({ operation: 'review.abandon', reason })).toMatchObject({
        replayability: 'status_required',
        next_action: 'review.status',
      });
    }
  });

  it('answers an unknown reason as an internal error instead of inventing a code', () => {
    const envelope = toRefusalFailure({ operation: 'review.assess', reason: 'wholly_made_up', field: 'consent' });

    expect(envelope).toMatchObject({ code: 'internal_error', next_action: 'review.status' });
    expect(validate(envelope), JSON.stringify(validate.errors)).toBe(true);
  });
});
