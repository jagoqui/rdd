import type { ReviewStartPorts } from '#review-start/application/ports/review-start-ports.port.ts';
import { prepareCandidate } from '#review-start/application/prepare-candidate/prepare-candidate.ts';
import type { StatusPreflightRequest } from '#review-start/application/status-preflight/status-preflight.model.ts';
import {
  buildStartArguments,
  buildStatusArguments,
} from '#review-start/domain/start-arguments/build-start-arguments/build-start-arguments.ts';
import { freshStartTransition } from '#review-start/domain/start-result/execute-transition/build-execute-transitions.ts';
import type { StatusWire } from '#review-start/domain/start-result/start-result.model.ts';
import {
  toStatusExecuteWire,
  toStatusRefusedWire,
  toStatusStopWire,
} from '#review-start/domain/start-result/to-status-wire/to-status-wire.ts';
import { toUntrackedCollectWire } from '#review-start/domain/start-result/to-status-wire/to-untracked-collect-wire.ts';
import { formatTargetEvidence } from '#review-start/domain/target-evidence/format-target-evidence/format-target-evidence.ts';

export const statusPreflight = async (
  ports: ReviewStartPorts,
  request: StatusPreflightRequest,
): Promise<StatusWire> => {
  const gate = await ports.mode.authorize('read');
  if (!gate.allowed) {
    return toStatusStopWire('rdd_disabled', { source: gate.source, continuation: gate.continuation });
  }
  const prepared = await prepareCandidate(ports, request);
  if (prepared.kind === 'refused') {
    return prepared.untracked === undefined
      ? toStatusRefusedWire(prepared.reason)
      : toUntrackedCollectWire(prepared.untracked, buildStatusArguments(request));
  }
  if (prepared.kind === 'consumed') {
    return toStatusStopWire('target_already_acknowledged', { target: prepared.target });
  }
  if (prepared.kind === 'boundary_stop') {
    return toStatusStopWire(prepared.code, { target: prepared.target });
  }
  const { candidate } = prepared.assessment;
  const startArguments = buildStartArguments({ ...request, targetEvidence: formatTargetEvidence(candidate) });
  return toStatusExecuteWire(candidate, freshStartTransition(startArguments));
};
