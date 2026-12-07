import type { CapturePorts, CaptureRefusal } from '#review-capture/application/capture/capture.model.ts';
import type {
  CaptureRefuterOutcome,
  CaptureRefuterRequest,
} from '#review-capture/application/capture/capture-refuter/capture-refuter.model.ts';
import { commitCapture } from '#review-capture/application/capture/commit-capture/commit-capture.ts';
import { prepareRefuterPrompt } from '#review-capture/application/capture/prepare-refuter-prompt/prepare-refuter-prompt.ts';
import type { AdmittedRoleValue } from '#review-capture/domain/admission/admission.model.ts';
import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';
import { selectRefuterClaims } from '#review-capture/domain/finding-outcome/select-refuter-claims/select-refuter-claims.ts';
import { settleLensPhase } from '#review-capture/domain/reduction/settle-lens-phase/settle-lens-phase.ts';
import { admitRefuterResult } from '#review-capture/domain/refuter/admit-refuter-result/admit-refuter-result.ts';
import { buildRefuterRequest } from '#review-capture/domain/refuter/build-refuter-request/build-refuter-request.ts';
import type { RefuterClaim, RefuterRequest } from '#review-capture/domain/refuter/refuter.model.ts';
import { readAdmittedFindings } from '#review-capture/domain/review-finding/read-admitted-findings/read-admitted-findings.ts';
import type { ReviewFinding } from '#review-capture/domain/review-finding/review-finding.model.ts';

const hasLensResult = ({ capture }: CaptureRecord, lens: string): boolean =>
  capture.admittedRoles.some((role) => role.role === 'lens' && role.lens === lens);

const slotRefusal = (record: CaptureRecord, request: CaptureRefuterRequest): CaptureRefusal | undefined => {
  const bound =
    record.status === 'reviewing' &&
    record.phaseRevision === request.phaseRevision &&
    record.lenses.every((lens) => hasLensResult(record, lens));
  if (!bound) {
    return 'capture_binding_mismatch';
  }
  return record.capture.admittedRoles.some(({ role }) => role === 'refuter') ? 'slot_unavailable' : undefined;
};

const toClaim = ({ id, location, claim }: ReviewFinding): RefuterClaim => ({
  id,
  proof: location.line === undefined ? location.path : `${location.path}:${location.line}`,
  claim,
});

const lensFindings = ({ capture }: CaptureRecord): ReadonlyArray<ReviewFinding> =>
  capture.admittedRoles.flatMap(({ role, lens, value }) =>
    role === 'lens' && lens !== undefined ? (readAdmittedFindings(value, lens) ?? []) : [],
  );

const buildRequest = (record: CaptureRecord, request: CaptureRefuterRequest): RefuterRequest | undefined => {
  const built = buildRefuterRequest({
    binding: { lineage: request.lineage, revision: request.phaseRevision, targetIdentity: record.target.identity },
    claims: selectRefuterClaims(lensFindings(record)).map((finding) => toClaim(finding)),
  });
  return built.kind === 'built' ? built.request : undefined;
};

const settleAdmission = async (
  ports: CapturePorts,
  request: CaptureRefuterRequest,
  role: AdmittedRoleValue,
): Promise<CaptureRefuterOutcome> => {
  const acknowledgementToken = ports.tokens.next();
  const result = await commitCapture(ports.store, request.lineage, (fresh) => {
    const stale = slotRefusal(fresh, request);
    if (stale !== undefined) {
      return { kind: 'refused', reason: stale };
    }
    const capture = { ...fresh.capture, admittedRoles: [...fresh.capture.admittedRoles, role] };
    return { kind: 'next', update: settleLensPhase({ lenses: fresh.lenses, capture, acknowledgementToken }) };
  });
  return result.kind === 'committed' ? { kind: 'captured', record: result.record } : result;
};

export const captureRefuter = async (
  ports: CapturePorts,
  request: CaptureRefuterRequest,
): Promise<CaptureRefuterOutcome> => {
  const record = await ports.store.read(request.lineage);
  if (record === undefined) {
    return { kind: 'refused', reason: 'record_missing' };
  }
  const refusal = slotRefusal(record, request);
  if (refusal !== undefined) {
    return { kind: 'refused', reason: refusal };
  }
  if (record.reviewer === undefined) {
    return { kind: 'refused', reason: 'reviewer_unavailable' };
  }
  const refuterRequest = buildRequest(record, request);
  if (refuterRequest === undefined) {
    return { kind: 'refused', reason: 'slot_unavailable' };
  }
  const prepared = await prepareRefuterPrompt(ports, record, refuterRequest);
  if (prepared.kind === 'refused') {
    return prepared;
  }
  const run = await ports.runner.run({ reviewer: record.reviewer, role: 'refuter', prompt: prepared.prompt });
  if (run.kind === 'failed') {
    return { kind: 'unavailable', reason: run.reason };
  }
  const decision = admitRefuterResult({ raw: run.content, request: refuterRequest });
  return decision.kind === 'rejected'
    ? { kind: 'rejected', rejection: decision }
    : settleAdmission(ports, request, decision.role);
};
