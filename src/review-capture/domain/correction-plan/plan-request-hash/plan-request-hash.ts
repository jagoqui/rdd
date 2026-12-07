import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';
import { buildCorrectionPlanRequest } from '#review-capture/domain/correction-plan/build-correction-plan-request/build-correction-plan-request.ts';
import { readFixFindings } from '#review-capture/domain/reduction/settle-correction-plan/read-fix-findings/read-fix-findings.ts';

export const planRequestHash = (record: CaptureRecord): string | undefined => {
  const findings = readFixFindings(record.capture);
  if (findings === undefined) {
    return undefined;
  }
  const built = buildCorrectionPlanRequest({
    lineage: record.lineage,
    revision: record.phaseRevision,
    target: record.target,
    budget: record.correctionBudget,
    findings,
  });
  return built.kind === 'built' ? built.request.requestHash : undefined;
};
