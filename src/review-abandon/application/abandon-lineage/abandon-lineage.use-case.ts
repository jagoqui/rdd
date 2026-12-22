import type { AbandonOutcome } from '#review-abandon/application/abandon-lineage/abandon-lineage.model.ts';
import type { AbandonPorts } from '#review-abandon/application/ports/abandon-ports.port.ts';
import type { RawAbandonRequest } from '#review-abandon/domain/abandon-request/abandon-request.model.ts';
import { parseAbandonRequest } from '#review-abandon/domain/abandon-request/parse-abandon-request/parse-abandon-request.ts';
import { toAbandonedWire } from '#review-abandon/domain/abandoned-wire/to-abandoned-wire/to-abandoned-wire.ts';
import { toAbandonmentRecord } from '#review-abandon/domain/abandonment-record/to-abandonment-record/to-abandonment-record.ts';
import { judgeAbandonment } from '#review-abandon/domain/judge-abandonment/judge-abandonment.ts';
import { matchKind } from '#shared/domain/match-kind/match-kind.ts';

// The terminal record is published before the lineage is removed, so a crash after the removal never loses the trace.
export const abandonLineage = async (
  { store, terminal, clock }: AbandonPorts,
  raw: RawAbandonRequest,
): Promise<AbandonOutcome> => {
  const parsed = parseAbandonRequest(raw);
  if (parsed.kind === 'invalid') {
    return { kind: 'refused', reason: 'request_invalid', field: parsed.field };
  }
  const { request } = parsed;
  const outcome = await store.discard(request.lineage, request.expectedRevision, async (authority) => {
    const refusal = judgeAbandonment(authority, request);
    if (refusal !== undefined) {
      return refusal;
    }
    await terminal.record(toAbandonmentRecord(authority.state, request, clock.now().toISOString()));
    return undefined;
  });
  return matchKind(outcome, {
    discarded: (): AbandonOutcome => ({ kind: 'abandoned', wire: toAbandonedWire(request.lineage, request.reason) }),
    refused: ({ refusal }) => ({ kind: 'refused', reason: 'authorization_mismatch', binding: refusal.binding }),
    stale: () => ({ kind: 'refused', reason: 'revision_stale' }),
    missing: () => ({ kind: 'refused', reason: 'authority_absent' }),
  });
};
