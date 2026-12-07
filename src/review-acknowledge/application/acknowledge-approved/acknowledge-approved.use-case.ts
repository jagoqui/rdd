import type { AcknowledgeOutcome } from '#review-acknowledge/application/acknowledge-approved/acknowledge-approved.model.ts';
import type { AcknowledgePorts } from '#review-acknowledge/application/ports/acknowledge-ports.port.ts';
import type { RawAcknowledgeRequest } from '#review-acknowledge/domain/acknowledge-request/acknowledge-request.model.ts';
import { parseAcknowledgeRequest } from '#review-acknowledge/domain/acknowledge-request/parse-acknowledge-request/parse-acknowledge-request.ts';
import { toAcknowledgedWire } from '#review-acknowledge/domain/acknowledged-wire/to-acknowledged-wire/to-acknowledged-wire.ts';
import type { ApprovedAuthorityState } from '#review-acknowledge/domain/approved-authority/approved-authority.model.ts';
import { judgeAcknowledgement } from '#review-acknowledge/domain/judge-acknowledgement/judge-acknowledgement.ts';

// The corrected candidate carries its own identity (PRD A4); both must read as consumed once the lineage is gone.
const consumedIdentities = ({ target, capture }: ApprovedAuthorityState): ReadonlyArray<string> =>
  [...new Set([target.identity, capture?.correction?.snapshot])].filter((identity) => identity !== undefined);

// The fact is published before the lineage is removed, so a crash after the burn never loses the dedup evidence.
export const acknowledgeApproved = async (
  { store, consumption }: AcknowledgePorts,
  raw: RawAcknowledgeRequest,
): Promise<AcknowledgeOutcome> => {
  const parsed = parseAcknowledgeRequest(raw);
  if (parsed.kind === 'invalid') {
    return { kind: 'refused', reason: 'request_invalid', field: parsed.field };
  }
  const { request } = parsed;
  const outcome = await store.discard(request.lineage, request.expectedRevision, async ({ state }) => {
    const refusal = judgeAcknowledgement(state, request);
    if (refusal !== undefined) {
      return refusal;
    }
    await Promise.all(
      consumedIdentities(state).map((identity) =>
        consumption.record({ identity, lineage: state.lineage, worktree: state.worktree }),
      ),
    );
    return undefined;
  });
  switch (outcome.kind) {
    case 'discarded':
      return { kind: 'acknowledged', wire: toAcknowledgedWire(outcome.record) };
    case 'refused':
      return { kind: 'refused', reason: outcome.refusal };
    case 'stale':
      return { kind: 'refused', reason: 'revision_stale' };
    case 'missing':
      return { kind: 'refused', reason: 'authority_absent' };
  }
};
