import type {
  RecoverPorts,
  RecoverRecord,
  RecoverTargetRequest,
} from '#review-recover/application/ports/recover-ports.port.ts';
import type { RecoverOutcome } from '#review-recover/application/recover-lineage/recover-lineage.model.ts';
import { buildSuccessorRequest, judgeRecovery } from '#review-recover/domain/plan-recovery/plan-recovery.ts';
import { parseRecoverRequest } from '#review-recover/domain/recover-request/parse-recover-request/parse-recover-request.ts';
import type {
  ExecuteRecoverRequest,
  RawRecoverRequest,
  RecoverRequest,
} from '#review-recover/domain/recover-request/recover-request.model.ts';
import type { RecoverTarget } from '#review-recover/domain/recoverable-state/recoverable-state.model.ts';
import {
  toPreflightWire,
  toRecoveredWire,
} from '#review-recover/domain/recovered-wire/to-recovered-wire/to-recovered-wire.ts';
import type { RecoveryBindingSubject } from '#review-recover/domain/recovery-binding/render-recovery-binding.model.ts';
import {
  authorizationSha256,
  renderRecoveryBinding,
  sameAuthorization,
} from '#review-recover/domain/recovery-binding/render-recovery-binding.ts';

const refused = (reason: string, field?: string): RecoverOutcome => ({
  kind: 'refused',
  reason,
  ...(field === undefined ? {} : { field }),
});

// A recovery keeps the predecessor's kind of review: a base-diff or overlay lineage stays on its frozen base, so a
// request that resolves another kind or another base is a different review, not a recovery.
const keepsKindAndBase = (predecessor: RecoverTarget, candidate: RecoverTarget): boolean =>
  candidate.kind === predecessor.kind &&
  (predecessor.kind === 'current-changes' || candidate.baseTree === predecessor.baseTree);

const targetRequestOf = (target: RecoverTargetRequest, predecessor: RecoverTarget): RecoverTargetRequest => ({
  ...target,
  ...(target.projection === undefined && predecessor.projection !== undefined
    ? { projection: predecessor.projection }
    : {}),
});

// A stored successor always carries its provenance; one that does not is unreadable as a recovery.
const recovered = ({ state, revision }: RecoverRecord, replayed: boolean): RecoverOutcome =>
  state.recovery === undefined
    ? refused('authority_absent')
    : { kind: 'recovered', wire: toRecoveredWire({ ...state, revision, recovery: state.recovery }, replayed) };

// An exact repeat finds the successor already stored with the same authority; `recoveredAt` is the stored one, so it
// is answered from the record instead of asking the store to compare a fresh timestamp.
const sameRecovery = (
  existing: RecoverRecord,
  { predecessorLineage, disposition }: ExecuteRecoverRequest,
  predecessorRevision: string,
  authorizationHash: string,
): boolean => {
  const { recovery } = existing.state;
  return (
    recovery !== undefined &&
    recovery.predecessorLineage === predecessorLineage &&
    recovery.predecessorRevision === predecessorRevision &&
    recovery.disposition === disposition &&
    recovery.authorizationSha256 === authorizationHash
  );
};

interface PreparedRecovery {
  readonly kind: 'ready';
  readonly predecessor: RecoverRecord;
  readonly candidate: RecoverTarget;
  readonly subject: RecoveryBindingSubject;
}

// Everything a preflight and an execution share: the predecessor, the target the request resolves to, the judgement
// that the recovery is allowed and the facts the maintainer signs.
const prepare = async (
  ports: RecoverPorts,
  request: RecoverRequest,
  target: RecoverTargetRequest,
): Promise<PreparedRecovery | RecoverOutcome> => {
  const predecessor = await ports.store.read(request.predecessorLineage);
  if (predecessor === undefined) {
    return refused('authority_absent');
  }
  const resolution = await ports.candidates.resolve(targetRequestOf(target, predecessor.state.target));
  if (resolution.kind === 'refused') {
    return refused(resolution.reason);
  }
  const { candidate } = resolution;
  if (!keepsKindAndBase(predecessor.state.target, candidate)) {
    return refused('request_invalid', 'base-ref');
  }
  const judgement = judgeRecovery(predecessor.state, request.disposition, candidate);
  if (judgement.kind === 'refused') {
    return refused(judgement.reason);
  }
  const subject = {
    repository: ports.repository,
    predecessorLineage: request.predecessorLineage,
    predecessorRevision: predecessor.revision,
    successorLineage: request.successorLineage,
    disposition: request.disposition,
    targetIdentity: candidate.identity,
  };
  return { kind: 'ready', predecessor, candidate, subject };
};

const refusalOfStore = (
  kind: 'occupied' | 'predecessor_missing' | 'predecessor_stale' | 'already_recovered',
): string => {
  if (kind === 'occupied') {
    return 'successor_occupied';
  }
  if (kind === 'predecessor_stale') {
    return 'revision_stale';
  }
  return kind === 'already_recovered' ? 'predecessor_already_recovered' : 'authority_absent';
};

const execute = async (
  ports: RecoverPorts,
  request: ExecuteRecoverRequest,
  { predecessor, candidate, subject }: PreparedRecovery,
): Promise<RecoverOutcome> => {
  if (request.expectedPredecessorRevision !== predecessor.revision) {
    return refused('revision_stale');
  }
  if (!sameAuthorization(renderRecoveryBinding(subject, request), request.maintainerAuthorization)) {
    return refused('authorization_mismatch');
  }
  const authorizationHash = authorizationSha256(request.maintainerAuthorization);
  const replay = async (): Promise<RecoverOutcome | undefined> => {
    const existing = await ports.store.read(request.successorLineage);
    return existing !== undefined && sameRecovery(existing, request, predecessor.revision, authorizationHash)
      ? recovered(existing, true)
      : undefined;
  };
  const stored = await replay();
  if (stored !== undefined) {
    return stored;
  }
  const changedLines = await ports.lines.count(candidate);
  const outcome = await ports.store.createSuccessor(
    buildSuccessorRequest({
      predecessor: predecessor.state,
      predecessorRevision: predecessor.revision,
      successorLineage: request.successorLineage,
      disposition: request.disposition,
      target: candidate,
      changedLines,
      correctionBudget: ports.budget.forLines(changedLines),
      actor: request.actor,
      reason: request.reason,
      authorizationSha256: authorizationHash,
      recoveredAt: ports.clock.now().toISOString(),
    }),
    request.expectedPredecessorRevision,
  );
  if ('record' in outcome) {
    return recovered(outcome.record, outcome.kind === 'replayed');
  }
  // A concurrent exact repeat can lose the race for the successor id with a fresh `recoveredAt`: the winner's record is
  // the same recovery, so the loser is answered as a replay and only a different authority stays occupied.
  return (outcome.kind === 'occupied' ? await replay() : undefined) ?? refused(refusalOfStore(outcome.kind));
};

export const recoverLineage = async (
  ports: RecoverPorts,
  raw: RawRecoverRequest,
  target: RecoverTargetRequest,
): Promise<RecoverOutcome> => {
  const parsed = parseRecoverRequest(raw);
  if (parsed.kind === 'invalid') {
    return refused('request_invalid', parsed.field);
  }
  const { request } = parsed;
  const prepared = await prepare(ports, request, target);
  if (prepared.kind !== 'ready') {
    return prepared;
  }
  return request.mode === 'preflight'
    ? { kind: 'prepared', wire: toPreflightWire(prepared.subject) }
    : execute(ports, request, prepared);
};
