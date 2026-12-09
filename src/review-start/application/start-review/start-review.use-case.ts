import type { RecordClosure } from '#review-start/application/build-record-request/build-record-request.model.ts';
import { buildRecordRequest } from '#review-start/application/build-record-request/build-record-request.ts';
import type { ReviewStartPorts } from '#review-start/application/ports/review-start-ports.port.ts';
import type { ReadyCandidate } from '#review-start/application/prepare-candidate/prepare-candidate.model.ts';
import { prepareCandidate } from '#review-start/application/prepare-candidate/prepare-candidate.ts';
import type {
  StartReviewRequest,
  StartReviewResult,
} from '#review-start/application/start-review/start-review.model.ts';
import { buildStartArguments } from '#review-start/domain/start-arguments/build-start-arguments/build-start-arguments.ts';
import type { RecordStatus, StartReviewerBackend } from '#review-start/domain/start-result/start-record.model.ts';
import {
  toDeclinedWire,
  toStartedWire,
  toStartRefusedWire,
  toStartStopWire,
} from '#review-start/domain/start-result/to-start-wire/to-start-wire.ts';
import { formatTargetEvidence } from '#review-start/domain/target-evidence/format-target-evidence/format-target-evidence.ts';

// A deterministic lineage replays its terminal record; only a maintainer can retire it (abandon).
const TERMINAL_WITHOUT_CONTINUATION: ReadonlyArray<RecordStatus> = ['invalidated', 'escalated'];

const persistStart = async (
  ports: ReviewStartPorts,
  request: StartReviewRequest,
  { assessment, choice }: ReadyCandidate,
  closure: RecordClosure,
  reviewer?: StartReviewerBackend,
): Promise<StartReviewResult> => {
  const lineage = ports.records.lineageFor({ worktree: ports.worktree, targetIdentity: assessment.candidate.identity });
  const outcome = await ports.records.createOrReplayStart(
    buildRecordRequest({
      worktree: ports.worktree,
      lineage,
      assessment,
      choice,
      closure,
      ...(request.agent === undefined ? {} : { agent: request.agent }),
      ...(reviewer === undefined ? {} : { reviewer }),
    }),
  );
  if (outcome.kind === 'occupied') {
    return toStartStopWire('transaction_already_bound', { lineage: outcome.lineage, target: assessment.candidate });
  }
  if (TERMINAL_WITHOUT_CONTINUATION.includes(outcome.record.state.status)) {
    return toStartStopWire('manual_intervention_required', {
      lineage: outcome.record.state.lineage,
      target: assessment.candidate,
    });
  }
  return toStartedWire({
    action: outcome.record.state.status === 'approved' ? 'closed' : outcome.kind,
    record: outcome.record,
    changedPaths: assessment.changedPaths,
    reasons: assessment.reasons,
  });
};

const startWithConsent = async (
  ports: ReviewStartPorts,
  request: StartReviewRequest,
  ready: ReadyCandidate,
  risk: 'medium' | 'high',
): Promise<StartReviewResult> => {
  const { assessment } = ready;
  if (request.consent === 'declined') {
    return toDeclinedWire({ risk, changedPaths: assessment.changedPaths, changedLines: assessment.changedLines });
  }
  const backend = await ports.backend.resolve();
  if (backend.kind === 'unavailable') {
    return toStartStopWire('reviewer_backend_unavailable', { target: assessment.candidate, reason: backend.reason });
  }
  const budget = await ports.budget.check(assessment.candidate);
  if (budget.kind !== 'within') {
    return toStartStopWire(budget.kind === 'over_budget' ? 'lens_context_budget_exceeded' : 'native_stop_required', {
      target: assessment.candidate,
    });
  }
  if (request.consent === 'granted') {
    return persistStart(
      ports,
      request,
      ready,
      { status: 'reviewing', consentChannel: request.consentChannel ?? 'relay' },
      backend.backend,
    );
  }
  return ports.consent.compose({
    risk,
    reasons: assessment.reasons,
    changedPaths: assessment.changedPaths,
    changedLines: assessment.changedLines,
    ...(request.locale === undefined ? {} : { locale: request.locale }),
    startArguments: buildStartArguments({ ...request, targetEvidence: formatTargetEvidence(assessment.candidate) }),
  });
};

export const startReview = async (ports: ReviewStartPorts, request: StartReviewRequest): Promise<StartReviewResult> => {
  const gate = await ports.mode.authorize('mutate');
  if (!gate.allowed) {
    return toStartStopWire('rdd_disabled', { source: gate.source, continuation: gate.continuation });
  }
  const mirror = await ports.mirror?.ensureFresh();
  if (mirror?.kind === 'stale') {
    return toStartStopWire('mirror_stale', { reason: mirror.reason });
  }
  const prepared = await prepareCandidate(ports, request);
  if (prepared.kind === 'refused') {
    return toStartRefusedWire(prepared.reason);
  }
  if (prepared.kind === 'consumed') {
    return toStartStopWire('target_already_acknowledged', { target: prepared.target });
  }
  if (prepared.kind === 'boundary_stop') {
    return toStartStopWire(prepared.code, { target: prepared.target });
  }
  const { risk } = prepared.assessment;
  return risk === 'passive'
    ? persistStart(ports, request, prepared, {
        status: 'approved',
        consentChannel: 'none',
        acknowledgementToken: ports.tokens.next(),
      })
    : startWithConsent(ports, request, prepared, risk);
};
