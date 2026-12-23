import type { ReopenPorts } from '#review-reopen-results/application/ports/reopen-ports.port.ts';
import type { ReopenOutcome } from '#review-reopen-results/application/reopen-results/reopen-results.model.ts';
import { judgeReopen, reopenedState } from '#review-reopen-results/domain/plan-reopen/plan-reopen.ts';
import {
  renderReopenBinding,
  sameAuthorization,
} from '#review-reopen-results/domain/render-reopen-binding/render-reopen-binding.ts';
import { parseReopenRequest } from '#review-reopen-results/domain/reopen-request/parse-reopen-request/parse-reopen-request.ts';
import type {
  RawReopenRequest,
  ReopenRequest,
} from '#review-reopen-results/domain/reopen-request/reopen-request.model.ts';
import type {
  ReopenableRecord,
  ReopenableState,
} from '#review-reopen-results/domain/reopenable-state/reopenable-state.model.ts';
import {
  toPreparedWire,
  toReopenedWire,
} from '#review-reopen-results/domain/reopened-wire/to-reopened-wire/to-reopened-wire.ts';

const sameLenses = (left: ReadonlyArray<string>, right: ReadonlyArray<string>): boolean =>
  left.length === right.length && left.toSorted().join() === right.toSorted().join();

// An exact repeat of an applied reopen finds the revision it named already behind the live one. It replays only for the
// same target and the same authorization the original apply was signed with, re-derived from the audit entry.
const replayOf = (
  { revision, state }: ReopenableRecord<ReopenableState>,
  request: ReopenRequest,
): ReopenOutcome | undefined => {
  const last = state.resultReopens?.at(-1);
  const isRepeat =
    !request.prepare &&
    last !== undefined &&
    state.target.identity === request.target &&
    last.previousRevision === request.expectedRevision &&
    last.reason === request.reason &&
    last.actor === request.actor &&
    sameLenses(last.quarantineLenses, request.quarantineLenses) &&
    sameAuthorization(
      renderReopenBinding(last.previousRevision, state, last.removed, request),
      request.maintainerAuthorization,
    );
  return isRepeat
    ? {
        kind: 'reopened',
        wire: toReopenedWire(
          { lineage: state.lineage, previousRevision: last.previousRevision, revision, status: state.status },
          last.removed,
          true,
        ),
      }
    : undefined;
};

export const reopenResults = async <S extends ReopenableState>(
  { store, clock }: ReopenPorts<S>,
  raw: RawReopenRequest,
): Promise<ReopenOutcome> => {
  const parsed = parseReopenRequest(raw);
  if (parsed.kind === 'invalid') {
    return { kind: 'refused', reason: 'request_invalid', field: parsed.field };
  }
  const { request } = parsed;
  const record = await store.read(request.lineage);
  if (record === undefined) {
    return { kind: 'refused', reason: 'authority_absent' };
  }
  if (record.revision !== request.expectedRevision) {
    return replayOf(record, request) ?? { kind: 'refused', reason: 'revision_stale' };
  }
  const judgement = judgeReopen(record.state, request);
  if (judgement.kind === 'refused') {
    return { kind: 'refused', reason: judgement.reason };
  }
  const binding = renderReopenBinding(record.revision, record.state, judgement.removed, request);
  if (request.prepare) {
    return { kind: 'prepared', wire: toPreparedWire(binding, judgement.removed) };
  }
  if (!sameAuthorization(binding, request.maintainerAuthorization)) {
    return { kind: 'refused', reason: 'authorization_mismatch' };
  }
  const next = reopenedState(record.state, {
    previousRevision: record.revision,
    reason: request.reason,
    actor: request.actor,
    quarantineLenses: request.quarantineLenses,
    removed: judgement.removed,
    reopenedAt: clock.now().toISOString(),
  });
  const outcome = await store.replace(request.lineage, record.revision, next);
  if (outcome.kind === 'replaced') {
    const { revision } = outcome.record;
    const wire = toReopenedWire(
      { lineage: request.lineage, previousRevision: record.revision, revision, status: 'reviewing' },
      judgement.removed,
      false,
    );
    return { kind: 'reopened', wire };
  }
  return { kind: 'refused', reason: outcome.kind === 'stale' ? 'revision_stale' : 'authority_absent' };
};
