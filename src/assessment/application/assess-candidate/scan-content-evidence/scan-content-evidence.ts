import { isInspectableChange } from '#assessment/application/assess-candidate/is-inspectable-change/is-inspectable-change.ts';
import type { CandidateChange } from '#assessment/application/read-candidate-changes/candidate-change.model.ts';
import { detectDangerousSink } from '#assessment/domain/dangerous-sink/detect-dangerous-sink/detect-dangerous-sink.ts';
import { diffLines } from '#assessment/domain/line-diff/diff-lines/diff-lines.ts';
import { hasInterpreterDirective } from '#assessment/domain/passive-content/has-interpreter-directive/has-interpreter-directive.ts';
import { detectProcessBoundary } from '#assessment/domain/risk-evidence/detect-process-boundary/detect-process-boundary.ts';
import { exceedsProcessScanLimit } from '#assessment/domain/risk-evidence/exceeds-process-scan-limit/exceeds-process-scan-limit.ts';
import { isContentScanEligiblePath } from '#assessment/domain/risk-evidence/is-content-scan-eligible-path/is-content-scan-eligible-path.ts';
import { isTestRiskPath } from '#assessment/domain/risk-evidence/is-test-risk-path/is-test-risk-path.ts';
import { pathExtension } from '#assessment/domain/risk-evidence/path-extension/path-extension.ts';
import { processScanLimitReason } from '#assessment/domain/risk-evidence/process-scan-limit-reason/process-scan-limit-reason.ts';
import type { RiskReason } from '#assessment/domain/risk-reason/risk-reason.model.ts';

const REGULAR_FILE_MODES: ReadonlySet<number | undefined> = new Set([0o100644, 0o100755]);
const MIN_DIRECTIVE_BYTES = 2;

const isShebangProbe = (change: CandidateChange, content: Uint8Array | undefined): boolean =>
  pathExtension(change.stat.path) === '' &&
  REGULAR_FILE_MODES.has(change.stat.newMode) &&
  content !== undefined &&
  content.length >= MIN_DIRECTIVE_BYTES &&
  hasInterpreterDirective(content);

const scanChange = async (change: CandidateChange): Promise<ReadonlyArray<RiskReason>> => {
  const { path } = change.stat;
  const extensionless = pathExtension(path) === '';
  if (!isInspectableChange(change.stat) || !(isContentScanEligiblePath(path) || extensionless)) {
    return [];
  }
  const content = await change.readNew();
  const { added } = diffLines(await change.readOld(), content);
  const sink = isTestRiskPath(path) ? undefined : detectDangerousSink(path, added);
  const boundary = detectProcessBoundary({
    path,
    addedLines: added,
    hasInterpreterDirective: isShebangProbe(change, content),
  });
  return [sink, boundary].filter((reason): reason is RiskReason => reason !== undefined);
};

// Bytes are read only while the whole candidate stays under the scan cap (RF-A1); over it, the cap itself is the evidence.
export const scanContentEvidence = async (
  changes: ReadonlyArray<CandidateChange>,
): Promise<ReadonlyArray<RiskReason>> => {
  const totalBytes = changes.reduce((sum, { oldSize, newSize }) => sum + oldSize + newSize, 0);
  if (exceedsProcessScanLimit(totalBytes)) {
    return [processScanLimitReason()];
  }
  const reasons: Array<RiskReason> = [];
  for (const change of changes) {
    reasons.push(...(await scanChange(change)));
  }
  return reasons;
};
