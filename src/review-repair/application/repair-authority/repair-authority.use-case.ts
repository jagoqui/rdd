import type { RepairPorts, RepairProof } from '#review-repair/application/ports/repair-ports.port.ts';
import type { RepairOutcome } from '#review-repair/application/repair-authority/repair-authority.model.ts';
import { REPAIR_CLASS } from '#review-repair/domain/plan-repair/plan-repair.constants.ts';
import { planRepair, sha256Identity } from '#review-repair/domain/plan-repair/plan-repair.ts';
import {
  renderRepairBinding,
  sameAuthorization,
} from '#review-repair/domain/render-repair-binding/render-repair-binding.ts';
import { parseRepairRequest } from '#review-repair/domain/repair-request/parse-repair-request/parse-repair-request.ts';
import type {
  ExecuteRepairRequest,
  RawRepairRequest,
} from '#review-repair/domain/repair-request/repair-request.model.ts';
import {
  toPreflightWire,
  toRepairedWire,
} from '#review-repair/domain/repaired-wire/to-repaired-wire/to-repaired-wire.ts';

const refused = (reason: string): RepairOutcome => ({ kind: 'refused', reason });

// An exact repeat finds the lineage already gone and a committed proof for the plan it names. It replays only with the
// authorization the original apply was signed with; any other text is a mismatch, not a second repair.
const replayOf = async (
  { quarantine }: RepairPorts,
  { lineage, planDigest, maintainerAuthorization }: ExecuteRepairRequest,
): Promise<'none' | 'mismatch' | RepairProof> => {
  const proof = await quarantine.findCommitted(lineage, planDigest);
  if (proof === undefined) {
    return 'none';
  }
  return proof.authorizationSha256 === sha256Identity(maintainerAuthorization) ? proof : 'mismatch';
};

const execute = async (ports: RepairPorts, request: ExecuteRepairRequest): Promise<RepairOutcome> => {
  const { lineage, planDigest, inventoryRevision, maintainerAuthorization, actor, reason } = request;
  const inventory = await ports.inventory.read();
  if (inventory.kind === 'incomplete') {
    return refused('plan_not_derivable');
  }
  const judgement = planRepair(ports.repository, inventory.records, lineage);
  if (judgement.kind === 'refused') {
    return refused(judgement.reason);
  }
  const { plan } = judgement;
  if (plan.digest !== planDigest || plan.inventoryRevision !== inventoryRevision) {
    return refused('plan_stale');
  }
  if (!sameAuthorization(renderRepairBinding(plan, request), maintainerAuthorization)) {
    return refused('authorization_mismatch');
  }
  const authorizationSha256 = sha256Identity(maintainerAuthorization);
  const moved = await ports.quarantine.move({
    lineage,
    planDigest: plan.digest,
    inventoryRevision: plan.inventoryRevision,
    anomalyClass: REPAIR_CLASS,
    actor,
    reason,
    authorizationSha256,
    repairedAt: ports.clock.now().toISOString(),
    verdict: plan.verdict,
  });
  return moved.kind === 'unsupported'
    ? refused('residue_unsupported')
    : { kind: 'repaired', wire: toRepairedWire(plan, { authorizationSha256, quarantinePath: moved.path }, false) };
};

export const repairAuthority = async (ports: RepairPorts, raw: RawRepairRequest): Promise<RepairOutcome> => {
  const parsed = parseRepairRequest(raw);
  if (parsed.kind === 'invalid') {
    return { kind: 'refused', reason: 'request_invalid', field: parsed.field };
  }
  const { request } = parsed;
  if (request.mode === 'preflight') {
    // Read-only and lock-free: a plan that goes stale before it is executed is caught under the lock at apply time.
    const inventory = await ports.inventory.read();
    if (inventory.kind === 'incomplete') {
      return refused('plan_not_derivable');
    }
    const judgement = planRepair(ports.repository, inventory.records, request.lineage);
    return judgement.kind === 'refused'
      ? refused(judgement.reason)
      : { kind: 'prepared', wire: toPreflightWire(judgement.plan) };
  }
  return ports.lock.withLock(async (): Promise<RepairOutcome> => {
    const replay = await replayOf(ports, request);
    if (replay === 'mismatch') {
      return refused('authorization_mismatch');
    }
    if (replay !== 'none') {
      const { lineage, planDigest } = request;
      return {
        kind: 'repaired',
        wire: toRepairedWire(
          { lineage, digest: planDigest, inventoryRevision: replay.inventoryRevision, verdict: replay.verdict },
          { authorizationSha256: replay.authorizationSha256, quarantinePath: replay.path },
          true,
        ),
      };
    }
    return execute(ports, request);
  });
};
