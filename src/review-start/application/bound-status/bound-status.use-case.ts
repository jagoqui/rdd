import type { BoundStatusRequest } from '#review-start/application/bound-status/bound-status.model.ts';
import type { ReviewStartPorts } from '#review-start/application/ports/review-start-ports.port.ts';
import { routeBoundState } from '#review-start/application/route-bound-state/route-bound-state.ts';
import type { StartRecord } from '#review-start/domain/start-result/start-record.model.ts';
import type { StatusWire } from '#review-start/domain/start-result/start-result.model.ts';
import {
  toStatusRefusedWire,
  toStatusStopWire,
} from '#review-start/domain/start-result/to-status-wire/to-status-wire.ts';
import { formatTargetEvidence } from '#review-start/domain/target-evidence/format-target-evidence/format-target-evidence.ts';
import { parseTargetEvidence } from '#review-start/domain/target-evidence/parse-target-evidence/parse-target-evidence.ts';

const checkBinding = (record: StartRecord, request: BoundStatusRequest): StatusWire | undefined => {
  const context = { target: record.state.target, lineage: record.state.lineage, revision: record.revision };
  if (request.revision !== undefined && request.revision !== record.revision) {
    return toStatusStopWire('revision_stale', context);
  }
  if (request.target === undefined) {
    return undefined;
  }
  const parsed = parseTargetEvidence(request.target);
  if (parsed.kind === 'invalid') {
    return toStatusRefusedWire('target_evidence_invalid');
  }
  return formatTargetEvidence(parsed.evidence) === formatTargetEvidence(record.state.target)
    ? undefined
    : toStatusStopWire('target_mismatch', context);
};

export const boundStatus = async (ports: ReviewStartPorts, request: BoundStatusRequest): Promise<StatusWire> => {
  const gate = await ports.mode.authorize('read');
  if (!gate.allowed) {
    return toStatusStopWire('rdd_disabled', { source: gate.source, continuation: gate.continuation });
  }
  const record = await ports.records.read(request.lineage);
  if (record === undefined) {
    return toStatusStopWire('lineage_unknown', { lineage: request.lineage });
  }
  return checkBinding(record, request) ?? routeBoundState(record);
};
