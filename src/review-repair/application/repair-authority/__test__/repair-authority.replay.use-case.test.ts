import type { RepairProof } from '#review-repair/application/ports/repair-ports.port.ts';
import {
  execution,
  harness,
  planOf,
  signer,
} from '#review-repair/application/repair-authority/__test__/repair-authority.harness.ts';
import { repairAuthority } from '#review-repair/application/repair-authority/repair-authority.use-case.ts';
import { sha256Identity } from '#review-repair/domain/plan-repair/plan-repair.ts';
import { renderRepairBinding } from '#review-repair/domain/render-repair-binding/render-repair-binding.ts';

describe('repairAuthority', () => {
  describe('replay', () => {
    const plan = planOf();
    const proof: RepairProof = {
      path: '/q/repair-review-one-x',
      authorizationSha256: sha256Identity(renderRepairBinding(plan, signer)),
      inventoryRevision: plan.inventoryRevision,
      verdict: plan.verdict,
    };

    it('converges on the committed proof for the same plan and authorization without moving again', async () => {
      const { ports, moves, events } = harness({ kind: 'complete', records: [] }, { proof });

      const outcome = await repairAuthority(ports, execution(plan));

      expect(outcome).toMatchObject({
        kind: 'repaired',
        wire: {
          record: {
            lineage_id: 'review-one',
            plan_digest: plan.digest,
            authority_inventory_revision: plan.inventoryRevision,
            quarantine_path: '/q/repair-review-one-x',
            retained_verdict: { order: 3, result_hash: 'r' },
            replayed: true,
          },
        },
      });
      expect(moves).toEqual([]);
      expect(events).toEqual(['lock']);
    });

    it('does not replay for a different authorization text', async () => {
      const { ports, moves } = harness({ kind: 'complete', records: [] }, { proof });

      expect(await repairAuthority(ports, execution(plan, { maintainerAuthorization: 'another signature' }))).toEqual({
        kind: 'refused',
        reason: 'authorization_mismatch',
      });
      expect(moves).toEqual([]);
    });
  });
});
