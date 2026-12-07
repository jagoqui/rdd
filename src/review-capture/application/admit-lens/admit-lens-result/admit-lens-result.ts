import type { AdmitLensInput } from '#review-capture/application/admit-lens/admit-lens.model.ts';
import type { AdmissionDecision } from '#review-capture/domain/admission/admission.model.ts';
import { checkFindingScope } from '#review-capture/domain/admission/check-finding-scope/check-finding-scope.ts';
import { checkInspectionCoverage } from '#review-capture/domain/admission/check-inspection-coverage/check-inspection-coverage.ts';
import { checkInspectionStatus } from '#review-capture/domain/admission/check-inspection-status/check-inspection-status.ts';
import { reject } from '#review-capture/domain/admission/reject/reject.ts';
import { applyCausality } from '#review-capture/domain/causality/apply-causality/apply-causality.ts';
import { DIFF_CAP_BYTES } from '#review-capture/domain/context-limits/context-limits.constants.ts';
import { canonicalizeLensResult } from '#review-capture/domain/lens-result/canonicalize-lens-result/canonicalize-lens-result.ts';
import { computeArtifactDigest } from '#review-capture/domain/lens-result/compute-artifact-digest/compute-artifact-digest.ts';
import { computeResultHash } from '#review-capture/domain/lens-result/compute-result-hash/compute-result-hash.ts';
import { evidenceReportsUnavailableInspection } from '#review-capture/domain/lens-result/evidence-reports-unavailable-inspection/evidence-reports-unavailable-inspection.ts';
import { extractJsonObject } from '#review-capture/domain/lens-result/extract-json-object/extract-json-object.ts';
import { parseLensResult } from '#review-capture/domain/lens-result/parse-lens-result/parse-lens-result.ts';
import { toLensResultWire } from '#review-capture/domain/lens-result/to-lens-result-wire/to-lens-result-wire.ts';
import { checkResultEcho } from '#review-capture/domain/role-binding/check-result-echo/check-result-echo.ts';
import { resolveLensBinding } from '#review-capture/domain/role-binding/resolve-lens-binding/resolve-lens-binding.ts';

export const admitLensResult = ({
  raw,
  binding,
  manifestPaths,
  changedLines,
  isKnownPath,
}: AdmitLensInput): AdmissionDecision => {
  const slot = resolveLensBinding(binding);
  if (slot.kind === 'rejected') {
    return slot;
  }
  const extracted = extractJsonObject(raw, DIFF_CAP_BYTES);
  if (extracted.kind === 'rejected') {
    return extracted;
  }
  const parsed = parseLensResult(extracted.value, slot.lens);
  if (parsed.kind === 'rejected') {
    return parsed;
  }
  const result = parsed.value;
  const refusal =
    checkResultEcho(result, binding.subjectHash, slot.lens) ??
    checkInspectionStatus(result.inspection) ??
    checkInspectionCoverage(result.inspection.paths, manifestPaths);
  if (refusal !== undefined) {
    return refusal;
  }
  if (result.evidence.some((text) => evidenceReportsUnavailableInspection(text))) {
    return reject(
      'incomplete',
      'evidence reports the candidate could not be inspected while inspection.status is completed; declare inspection.status incomplete with a reason instead',
    );
  }
  const frozen = new Set(manifestPaths);
  const scope = checkFindingScope({
    findings: result.findings,
    manifestPaths,
    isKnownPath: isKnownPath ?? ((path) => frozen.has(path)),
  });
  if (scope !== undefined) {
    return scope;
  }
  const causality = applyCausality(result.findings, changedLines);
  if (causality.kind === 'rejected') {
    return causality;
  }
  const value = toLensResultWire({ ...result, findings: causality.findings }, slot.lens, binding.subjectHash);
  return {
    kind: 'admitted',
    role: {
      role: 'lens',
      lens: slot.lens,
      order: slot.order,
      subjectHash: binding.subjectHash,
      artifactDigest: computeArtifactDigest(raw),
      resultHash: computeResultHash(canonicalizeLensResult(value)),
      value,
    },
  };
};
