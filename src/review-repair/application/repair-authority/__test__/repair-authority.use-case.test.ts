import {
  complete,
  escalated,
  execution,
  harness,
  planOf,
  REVISION,
  signer,
} from '#review-repair/application/repair-authority/__test__/repair-authority.harness.ts';
import { repairAuthority } from '#review-repair/application/repair-authority/repair-authority.use-case.ts';
import { sha256Identity } from '#review-repair/domain/plan-repair/plan-repair.ts';
import { renderRepairBinding } from '#review-repair/domain/render-repair-binding/render-repair-binding.ts';
import type { Inventory } from '#review-repair/domain/repairable-state/repairable-state.model.ts';

describe('repairAuthority preflight', () => {
  it('names the invalid request field', async () => {
    const { ports } = harness();

    expect(await repairAuthority(ports, { lineage: 'review-one' })).toEqual({
      kind: 'refused',
      reason: 'request_invalid',
      field: 'actor',
    });
  });

  it('publishes the plan without taking the lock or moving anything', async () => {
    const { ports, moves, events } = harness();

    const outcome = await repairAuthority(ports, { lineage: 'review-one', preflight: 'true' });

    expect(outcome).toMatchObject({
      kind: 'prepared',
      wire: {
        mode: 'preflight',
        plan: { plan_digest: planOf().digest, authority_inventory_revision: planOf().inventoryRevision },
      },
    });
    expect(events).toEqual(['read']);
    expect(moves).toEqual([]);
  });

  it('refuses an incomplete inventory and a lineage it cannot repair', async () => {
    const preflight = { lineage: 'review-one', preflight: 'true' };

    expect(await repairAuthority(harness({ kind: 'incomplete' }).ports, preflight)).toEqual({
      kind: 'refused',
      reason: 'plan_not_derivable',
    });
    expect(await repairAuthority(harness().ports, { ...preflight, lineage: 'review-two' })).toEqual({
      kind: 'refused',
      reason: 'authority_absent',
    });
  });
});

describe('repairAuthority execution', () => {
  it('quarantines the lineage under the lock and reports the committed proof', async () => {
    const { ports, moves, events } = harness();
    const plan = planOf();
    const authorizationSha256 = sha256Identity(renderRepairBinding(plan, signer));

    const outcome = await repairAuthority(ports, execution());

    expect(outcome).toMatchObject({
      kind: 'repaired',
      wire: {
        mode: 'execute',
        record: {
          status: 'committed',
          lineage_id: 'review-one',
          plan_digest: plan.digest,
          authorization_sha256: authorizationSha256,
          quarantine_path: '/q/repair-review-one-x',
          replayed: false,
        },
      },
    });
    expect(moves).toEqual([
      {
        lineage: 'review-one',
        planDigest: plan.digest,
        inventoryRevision: plan.inventoryRevision,
        anomalyClass: 'rejected_targeted_validator_terminal',
        ...signer,
        authorizationSha256,
        repairedAt: '2026-12-23T00:00:00.000Z',
        verdict: plan.verdict,
      },
    ]);
    expect(events.slice(0, 2)).toEqual(['lock', 'read']);
  });

  it.each([
    ['plan digest', { planDigest: `sha256:${'c'.repeat(64)}` }],
    ['inventory revision', { inventoryRevision: `sha256:${'c'.repeat(64)}` }],
  ])('refuses a stale %s without moving anything', async (_name, override) => {
    const { ports, moves } = harness();

    expect(await repairAuthority(ports, execution(planOf(), override))).toEqual({
      kind: 'refused',
      reason: 'plan_stale',
    });
    expect(moves).toEqual([]);
  });

  it('refuses an authorization that does not carry the plan, the actor and the reason', async () => {
    const { ports, moves } = harness();
    const mismatch = { kind: 'refused', reason: 'authorization_mismatch' };

    expect(await repairAuthority(ports, execution(planOf(), { maintainerAuthorization: 'something else' }))).toEqual(
      mismatch,
    );
    expect(await repairAuthority(ports, execution(planOf(), { actor: 'someone-else' }))).toEqual(mismatch);
    expect(moves).toEqual([]);
  });
});

describe('repairAuthority execution refusals', () => {
  it('refuses an incomplete inventory, an unknown lineage and an ineligible state', async () => {
    const plan = planOf();
    const approved: Inventory = {
      kind: 'complete',
      records: [{ lineage: 'review-one', revision: REVISION, state: { ...escalated, status: 'approved' } }],
    };

    expect(await repairAuthority(harness({ kind: 'incomplete' }).ports, execution(plan))).toEqual({
      kind: 'refused',
      reason: 'plan_not_derivable',
    });
    expect(await repairAuthority(harness(complete).ports, execution(plan, { lineage: 'review-two' }))).toEqual({
      kind: 'refused',
      reason: 'authority_absent',
    });
    expect(await repairAuthority(harness(approved).ports, execution(plan))).toEqual({
      kind: 'refused',
      reason: 'lineage_not_repairable',
    });
  });

  it('refuses a lineage directory that holds anything but regular files', async () => {
    const { ports } = harness(complete, { move: { kind: 'unsupported' } });

    expect(await repairAuthority(ports, execution())).toEqual({ kind: 'refused', reason: 'residue_unsupported' });
  });
});
