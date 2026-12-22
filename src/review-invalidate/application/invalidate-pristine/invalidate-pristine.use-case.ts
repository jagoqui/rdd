import type {
  InvalidateOutcome,
  InvalidateRefusalReason,
} from '#review-invalidate/application/invalidate-pristine/invalidate-pristine.model.ts';
import type { InvalidatePorts } from '#review-invalidate/application/ports/invalidate-ports.port.ts';
import type { RawInvalidateRequest } from '#review-invalidate/domain/invalidate-request/invalidate-request.model.ts';
import { parseInvalidateRequest } from '#review-invalidate/domain/invalidate-request/parse-invalidate-request/parse-invalidate-request.ts';
import { toInvalidatedWire } from '#review-invalidate/domain/invalidated-wire/to-invalidated-wire/to-invalidated-wire.ts';
import { isPristine } from '#review-invalidate/domain/is-pristine/is-pristine.ts';
import { matchKind } from '#shared/domain/match-kind/match-kind.ts';

const refused = (reason: InvalidateRefusalReason): InvalidateOutcome => ({ kind: 'refused', reason });

// The write is a compare-and-set on the revision the pristine check read, so a capture landing in between is stale.
export const invalidatePristine = async (
  { store, mode }: InvalidatePorts,
  raw: RawInvalidateRequest,
): Promise<InvalidateOutcome> => {
  if (!(await mode.isEnabled())) {
    return refused('rdd_disabled');
  }
  const parsed = parseInvalidateRequest(raw);
  if (parsed.kind === 'invalid') {
    return { kind: 'refused', reason: 'request_invalid', field: parsed.field };
  }
  const { lineage, expectedRevision, reason } = parsed.request;
  const record = await store.read(lineage);
  if (record === undefined) {
    return refused('authority_absent');
  }
  if (record.revision !== expectedRevision) {
    return refused('revision_stale');
  }
  if (!isPristine(record.state)) {
    return refused('not_pristine');
  }
  const written = await store.markInvalidated(lineage, expectedRevision, reason);
  return matchKind(written, {
    invalidated: ({ revision }): InvalidateOutcome => ({
      kind: 'invalidated',
      wire: toInvalidatedWire(lineage, revision),
    }),
    stale: () => refused('revision_stale'),
    missing: () => refused('authority_absent'),
  });
};
