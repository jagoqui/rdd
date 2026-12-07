import type { CaptureRefusal } from '#review-capture/application/capture/capture.model.ts';
import type {
  CaptureCorrectionPlanOutcome,
  CorrectionPlanCaptureRequest,
} from '#review-capture/application/capture/capture-correction-plan/capture-correction-plan.model.ts';
import { commitCapture } from '#review-capture/application/capture/commit-capture/commit-capture.ts';
import type { CaptureRecordStore } from '#review-capture/application/ports/capture-record-store.port.ts';
import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';
import { admitCorrectionLines } from '#review-capture/domain/correction-plan/admit-correction-lines/admit-correction-lines.ts';
import { buildCorrectionPlanRequest } from '#review-capture/domain/correction-plan/build-correction-plan-request/build-correction-plan-request.ts';
import { readFixFindings } from '#review-capture/domain/reduction/settle-correction-plan/read-fix-findings/read-fix-findings.ts';
import { settleCorrectionPlan } from '#review-capture/domain/reduction/settle-correction-plan/settle-correction-plan.ts';

const hasPlanRequestHash = (record: CaptureRecord, requestHash: string): boolean => {
  const findings = readFixFindings(record.capture);
  if (findings === undefined) {
    return false;
  }
  const built = buildCorrectionPlanRequest({
    lineage: record.lineage,
    revision: record.phaseRevision,
    target: record.target,
    budget: record.correctionBudget,
    findings,
  });
  return built.kind === 'built' && built.request.requestHash === requestHash;
};

const planRefusal = (record: CaptureRecord, request: CorrectionPlanCaptureRequest): CaptureRefusal | undefined => {
  if (record.status !== 'correction_required' || record.phaseRevision !== request.phaseRevision) {
    return 'capture_binding_mismatch';
  }
  if (record.capture.correction !== undefined) {
    return 'slot_unavailable';
  }
  return hasPlanRequestHash(record, request.requestHash) ? undefined : 'capture_binding_mismatch';
};

export const captureCorrectionPlan = async (
  ports: { readonly store: CaptureRecordStore },
  request: CorrectionPlanCaptureRequest,
): Promise<CaptureCorrectionPlanOutcome> => {
  const record = await ports.store.read(request.lineage);
  if (record === undefined) {
    return { kind: 'refused', reason: 'record_missing' };
  }
  const refusal = planRefusal(record, request);
  if (refusal !== undefined) {
    return { kind: 'refused', reason: refusal };
  }
  const forecast = admitCorrectionLines({ proposedLines: request.correctionLines, remaining: record.correctionBudget });
  if (forecast.kind === 'rejected') {
    return forecast.reason === 'over_remaining'
      ? { kind: 'refused', reason: 'correction_budget_exceeded' }
      : { kind: 'rejected', reason: forecast.reason };
  }
  const result = await commitCapture(ports.store, request.lineage, (fresh) => {
    const stale = planRefusal(fresh, request);
    return stale === undefined
      ? { kind: 'next', update: settleCorrectionPlan(fresh.capture, forecast.lines) }
      : { kind: 'refused', reason: stale };
  });
  return result.kind === 'committed' ? { kind: 'planned', record: result.record } : result;
};
