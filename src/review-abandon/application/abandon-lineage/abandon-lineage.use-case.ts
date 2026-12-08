import type { AbandonOutcome } from '#review-abandon/application/abandon-lineage/abandon-lineage.model.ts';
import type { AbandonPorts } from '#review-abandon/application/ports/abandon-ports.port.ts';
import type { RawAbandonRequest } from '#review-abandon/domain/abandon-request/abandon-request.model.ts';
import { parseAbandonRequest } from '#review-abandon/domain/abandon-request/parse-abandon-request/parse-abandon-request.ts';
import { toAbandonedWire } from '#review-abandon/domain/abandoned-wire/to-abandoned-wire/to-abandoned-wire.ts';
import { toAbandonmentRecord } from '#review-abandon/domain/abandonment-record/to-abandonment-record/to-abandonment-record.ts';
import { judgeAbandonment } from '#review-abandon/domain/judge-abandonment/judge-abandonment.ts';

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
  switch (outcome.kind) {
    case 'discarded':
      return { kind: 'abandoned', wire: toAbandonedWire(request.lineage, request.reason) };
    case 'refused':
      return { kind: 'refused', reason: 'authorization_mismatch', binding: outcome.refusal.binding };
    case 'stale':
      return { kind: 'refused', reason: 'revision_stale' };
    case 'missing':
      return { kind: 'refused', reason: 'authority_absent' };
  }
};
