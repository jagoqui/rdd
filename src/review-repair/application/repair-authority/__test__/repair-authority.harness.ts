import type {
  QuarantineOutcome,
  QuarantineRequest,
  RepairPorts,
  RepairProof,
} from '#review-repair/application/ports/repair-ports.port.ts';
import type { RepairPlan } from '#review-repair/domain/plan-repair/plan-repair.model.ts';
import { planRepair } from '#review-repair/domain/plan-repair/plan-repair.ts';
import { renderRepairBinding } from '#review-repair/domain/render-repair-binding/render-repair-binding.ts';
import type { RawRepairRequest } from '#review-repair/domain/repair-request/repair-request.model.ts';
import type { Inventory, RepairableState } from '#review-repair/domain/repairable-state/repairable-state.model.ts';

export const REVISION = `sha256:${'a'.repeat(64)}`;
export const escalated: RepairableState = {
  lineage: 'review-one',
  status: 'escalated',
  worktree: '/repo',
  capture: {
    admittedRoles: [
      {
        role: 'validator',
        order: 3,
        subjectHash: 's',
        artifactDigest: 'a',
        resultHash: 'r',
        value: { outcome: 'failed' },
      },
    ],
    correction: { snapshot: 'snap' },
  },
};
export const complete: Inventory = {
  kind: 'complete',
  records: [{ lineage: 'review-one', revision: REVISION, state: escalated }],
};

export const planOf = (inventory: Inventory = complete): RepairPlan => {
  const judgement = inventory.kind === 'complete' ? planRepair('/repo', inventory.records, 'review-one') : undefined;
  if (judgement?.kind !== 'planned') {
    throw new TypeError('expected a plan');
  }
  return judgement.plan;
};
export const signer = { actor: 'maintainer', reason: 'rejected correction' };
export const execution = (plan: RepairPlan = planOf(), override: RawRepairRequest = {}): RawRepairRequest => ({
  lineage: 'review-one',
  ...signer,
  planDigest: plan.digest,
  inventoryRevision: plan.inventoryRevision,
  maintainerAuthorization: renderRepairBinding(plan, signer),
  ...override,
});

export const harness = (
  inventory: Inventory = complete,
  { move, proof }: { move?: QuarantineOutcome; proof?: RepairProof } = {},
) => {
  const moves: Array<QuarantineRequest> = [];
  const events: Array<string> = [];
  const ports: RepairPorts = {
    repository: '/repo',
    lock: {
      withLock: async (operation) => {
        events.push('lock');
        return operation();
      },
    },
    inventory: {
      read: () => {
        events.push('read');
        return Promise.resolve(inventory);
      },
    },
    quarantine: {
      move: (request) => {
        moves.push(request);
        return Promise.resolve(move ?? { kind: 'moved', path: '/q/repair-review-one-x' });
      },
      findCommitted: () => Promise.resolve(proof),
    },
    clock: { now: () => new Date('2026-12-23T00:00:00.000Z') },
  };
  return { ports, moves, events };
};
