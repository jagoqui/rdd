import type { ReclaimPorts } from '#review-reclaim/application/ports/reclaim-ports.port.ts';
import type { ReclaimOutcome } from '#review-reclaim/application/reclaim-store/reclaim-store.model.ts';
import { judgeResidue } from '#review-reclaim/domain/judge-residue/judge-residue.ts';
import { parseReclaimRequest } from '#review-reclaim/domain/reclaim-request/parse-reclaim-request/parse-reclaim-request.ts';
import type { RawReclaimRequest } from '#review-reclaim/domain/reclaim-request/reclaim-request.model.ts';
import { toReclaimedWire } from '#review-reclaim/domain/reclaimed-wire/to-reclaimed-wire/to-reclaimed-wire.ts';

export const reclaimIncompleteStore = async (
  { lock, residue, clock }: ReclaimPorts,
  raw: RawReclaimRequest,
): Promise<ReclaimOutcome> => {
  const parsed = parseReclaimRequest(raw);
  if (parsed.kind === 'invalid') {
    return { kind: 'refused', reason: 'request_invalid', field: parsed.field };
  }
  const { request } = parsed;
  return lock.withLock(async (): Promise<ReclaimOutcome> => {
    const entries = await residue.inspect(request.lineage);
    if (entries === undefined) {
      return { kind: 'refused', reason: 'authority_absent' };
    }
    const refusal = judgeResidue(entries);
    if (refusal !== undefined) {
      return { kind: 'refused', reason: refusal };
    }
    const names = entries.map(({ name }) => name);
    const quarantinePath = await residue.quarantine(request, names, clock.now().toISOString());
    return { kind: 'reclaimed', wire: toReclaimedWire(request, quarantinePath, names) };
  });
};
