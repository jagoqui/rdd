import type { AcknowledgeOutcome } from '#review-acknowledge/application/acknowledge-approved/acknowledge-approved.model.ts';
import type { AcknowledgePorts } from '#review-acknowledge/application/ports/acknowledge-ports.port.ts';
import type { RawAcknowledgeRequest } from '#review-acknowledge/domain/acknowledge-request/acknowledge-request.model.ts';
import { parseAcknowledgeRequest } from '#review-acknowledge/domain/acknowledge-request/parse-acknowledge-request/parse-acknowledge-request.ts';
import { toAcknowledgedWire } from '#review-acknowledge/domain/acknowledged-wire/to-acknowledged-wire/to-acknowledged-wire.ts';
import type { ApprovedAuthorityState } from '#review-acknowledge/domain/approved-authority/approved-authority.model.ts';
import { judgeAcknowledgement } from '#review-acknowledge/domain/judge-acknowledgement/judge-acknowledgement.ts';
import { matchKind } from '#shared/domain/match-kind/match-kind.ts';

const OVERLAY_KIND = 'base-workspace-overlay';

// The corrected candidate carries its own identity (PRD A4): the frozen fix-diff, and the current-changes identity
// that STATUS and ASSESS compute for the corrected worktree. All of them must read as consumed once the lineage is gone.
const consumedIdentities = async (
  { corrected }: AcknowledgePorts,
  { target, capture, worktree }: ApprovedAuthorityState,
): Promise<ReadonlyArray<string>> => {
  const snapshot = capture?.correction?.snapshot;
  const current =
    snapshot === undefined
      ? undefined
      : await corrected.currentIdentity({
          worktree,
          baseTree: target.candidateTree,
          snapshot,
          ...(target.projection === undefined ? {} : { projection: target.projection }),
          ...(target.kind === OVERLAY_KIND && target.baseTree !== undefined ? { overlayBase: target.baseTree } : {}),
        });
  return [...new Set([target.identity, snapshot, current])].filter((identity) => identity !== undefined);
};

// The fact is published before the lineage is removed, so a crash after the burn never loses the dedup evidence.
export const acknowledgeApproved = async (
  ports: AcknowledgePorts,
  raw: RawAcknowledgeRequest,
): Promise<AcknowledgeOutcome> => {
  const parsed = parseAcknowledgeRequest(raw);
  if (parsed.kind === 'invalid') {
    return { kind: 'refused', reason: 'request_invalid', field: parsed.field };
  }
  const { request } = parsed;
  const outcome = await ports.store.discard(request.lineage, request.expectedRevision, async ({ state }) => {
    const refusal = judgeAcknowledgement(state, request);
    if (refusal !== undefined) {
      return refusal;
    }
    await Promise.all(
      (await consumedIdentities(ports, state)).map((identity) =>
        ports.consumption.record({ identity, lineage: state.lineage, worktree: state.worktree }),
      ),
    );
    return undefined;
  });
  return matchKind(outcome, {
    discarded: ({ record }): AcknowledgeOutcome => ({ kind: 'acknowledged', wire: toAcknowledgedWire(record) }),
    refused: ({ refusal }) => ({ kind: 'refused', reason: refusal }),
    stale: () => ({ kind: 'refused', reason: 'revision_stale' }),
    missing: () => ({ kind: 'refused', reason: 'authority_absent' }),
  });
};
