import { createAbandonPorts } from '#compose-abandon.ts';
import { createAcknowledgePorts } from '#compose-acknowledge.ts';
import { createInspectAuthorityPorts } from '#compose-inspect-authority.ts';
import { createInvalidatePorts } from '#compose-invalidate.ts';
import { createReclaimPorts } from '#compose-reclaim.ts';
import { createReopenResultsPorts } from '#compose-reopen-results.ts';
import { createRepairPorts } from '#compose-repair.ts';
import { createValidatePorts } from '#compose-validate.ts';
import type { CoreVerbHandlersOptions } from '#compose-verb-handlers-core-options.model.ts';
import { completed, failed, refused } from '#compose-verb-handlers-core-result.ts';
import { listRepositories } from '#cross-repository/application/list-repositories/list-repositories.use-case.ts';
import { createNodeRootsFs } from '#cross-repository/infrastructure/node-roots-fs/node-roots-fs.adapter.ts';
import { abandonLineage } from '#review-abandon/application/abandon-lineage/abandon-lineage.use-case.ts';
import { acknowledgeApproved } from '#review-acknowledge/application/acknowledge-approved/acknowledge-approved.use-case.ts';
import type { VerbHandler } from '#review-command/application/ports/verb-handlers.port.ts';
import { inspectAuthority } from '#review-inspect-authority/application/inspect-authority/inspect-authority.use-case.ts';
import { invalidatePristine } from '#review-invalidate/application/invalidate-pristine/invalidate-pristine.use-case.ts';
import { reclaimIncompleteStore } from '#review-reclaim/application/reclaim-store/reclaim-store.use-case.ts';
import { reopenResults } from '#review-reopen-results/application/reopen-results/reopen-results.use-case.ts';
import { repairAuthority } from '#review-repair/application/repair-authority/repair-authority.use-case.ts';
import { validateGate } from '#review-validate/application/validate-gate/validate-gate.use-case.ts';

export const createAcknowledgeHandler =
  (options: CoreVerbHandlersOptions): VerbHandler =>
  async ({ flags }) => {
    const { lineage, target, token } = flags;
    const outcome = await acknowledgeApproved(await createAcknowledgePorts(options), {
      lineage,
      target,
      expectedRevision: flags['expected-revision'],
      token,
    });
    return outcome.kind === 'acknowledged'
      ? completed(outcome.wire)
      : refused('review.acknowledge-approved', outcome, lineage);
  };

export const createValidateHandler =
  (options: CoreVerbHandlersOptions): VerbHandler =>
  async ({ flags }) => {
    const { gate } = flags;
    const outcome = await validateGate(await createValidatePorts(options), gate);
    return outcome.kind === 'reported'
      ? completed(outcome.wire)
      : failed({ operation: 'review.validate', reason: outcome.reason, field: 'gate' });
  };

export const createInvalidateHandler =
  (options: CoreVerbHandlersOptions): VerbHandler =>
  async ({ flags }) => {
    const { lineage, reason } = flags;
    const outcome = await invalidatePristine(await createInvalidatePorts(options), {
      lineage,
      expectedRevision: flags['expected-revision'],
      reason,
    });
    return outcome.kind === 'invalidated' ? completed(outcome.wire) : refused('review.invalidate', outcome, lineage);
  };

export const createAbandonHandler =
  (options: CoreVerbHandlersOptions): VerbHandler =>
  async ({ flags }) => {
    const { lineage, reason, actor } = flags;
    const outcome = await abandonLineage(await createAbandonPorts(options), {
      lineage,
      expectedRevision: flags['expected-revision'],
      reason,
      actor,
      maintainerAuthorization: flags['maintainer-authorization'],
    });
    return outcome.kind === 'abandoned' ? completed(outcome.wire) : refused('review.abandon', outcome, lineage);
  };

// Read-only and lock-free: it reports damaged entries as findings, so it is neither mode-gated nor a refusal source.
export const createInspectAuthorityHandler =
  (options: CoreVerbHandlersOptions): VerbHandler =>
  async () =>
    completed(await inspectAuthority(await createInspectAuthorityPorts(options)));

// Maintenance, like abandon: sanctioned separately from the mode switch, so it is not mode-gated.
export const createReclaimHandler =
  (options: CoreVerbHandlersOptions): VerbHandler =>
  async ({ flags }) => {
    const { lineage, reason, actor } = flags;
    const outcome = await reclaimIncompleteStore(await createReclaimPorts(options), { lineage, reason, actor });
    return outcome.kind === 'reclaimed' ? completed(outcome.wire) : refused('review.reclaim', outcome, lineage);
  };

// Maintenance too: reopening quarantines admitted results and is sanctioned apart from the mode switch.
export const createReopenResultsHandler =
  (options: CoreVerbHandlersOptions): VerbHandler =>
  async ({ flags }) => {
    const { lineage, reason, actor, target, prepare } = flags;
    const outcome = await reopenResults(await createReopenResultsPorts(options), {
      lineage,
      expectedRevision: flags['expected-revision'],
      target,
      reason,
      actor,
      quarantineLens: flags['quarantine-lens'],
      prepare,
      maintainerAuthorization: flags['maintainer-authorization'],
    });
    return outcome.kind === 'refused' ? refused('review.reopen-results', outcome, lineage) : completed(outcome.wire);
  };

// Maintenance too: quarantining a rejected-validator lineage is sanctioned apart from the mode switch. `--preflight` is
// the read-only half that publishes the plan digest, the inventory revision and the text to sign.
export const createRepairHandler =
  (options: CoreVerbHandlersOptions): VerbHandler =>
  async ({ flags }) => {
    const { lineage, actor, reason, preflight } = flags;
    const outcome = await repairAuthority(await createRepairPorts(options), {
      lineage,
      actor,
      reason,
      preflight,
      planDigest: flags['plan-digest'],
      inventoryRevision: flags['inventory-revision'],
      maintainerAuthorization: flags['maintainer-authorization'],
    });
    return outcome.kind === 'refused' ? refused('review.repair', outcome, lineage) : completed(outcome.wire);
  };

// Read-only like inspect-authority: it publishes names from the roots fixed at start, so it is not mode-gated.
export const createListRepositoriesHandler =
  ({ allowRoots = [] }: CoreVerbHandlersOptions): VerbHandler =>
  async () => {
    const outcome = await listRepositories(allowRoots, createNodeRootsFs());
    return outcome.kind === 'listed' ? completed(outcome.wire) : refused('review.list-repositories', outcome);
  };
