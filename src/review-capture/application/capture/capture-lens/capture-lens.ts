import { admitLensResult } from '#review-capture/application/admit-lens/admit-lens-result/admit-lens-result.ts';
import type {
  CaptureLensOutcome,
  CapturePorts,
  CaptureRefusal,
} from '#review-capture/application/capture/capture.model.ts';
import { commitCapture } from '#review-capture/application/capture/commit-capture/commit-capture.ts';
import { prepareLensPrompt } from '#review-capture/application/capture/prepare-lens-prompt/prepare-lens-prompt.ts';
import type { AdmittedRoleValue } from '#review-capture/domain/admission/admission.model.ts';
import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';
import { settleLensPhase } from '#review-capture/domain/reduction/settle-lens-phase/settle-lens-phase.ts';
import { checkLensSlot } from '#review-capture/domain/role-binding/check-lens-slot/check-lens-slot.ts';
import type { LensSlotRequest, RoleBinding } from '#review-capture/domain/role-binding/role-binding.model.ts';

const bindingOf = ({ lineage, phaseRevision, subjectHash, lens, order }: LensSlotRequest): RoleBinding => ({
  lineage,
  revision: phaseRevision,
  subjectHash,
  role: 'lens',
  lens,
  order,
});

const slotRefusal = (record: CaptureRecord, request: LensSlotRequest): CaptureRefusal | undefined => {
  const slot = checkLensSlot(record, request);
  return slot === 'open' ? undefined : slot;
};

export const captureLens = async (ports: CapturePorts, request: LensSlotRequest): Promise<CaptureLensOutcome> => {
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
  const binding = bindingOf(request);
  const prepared = await prepareLensPrompt(ports, record, request.lens, binding);
  if (prepared.kind === 'refused') {
    return prepared;
  }
  const run = await ports.runner.run({ reviewer: record.reviewer, role: 'lens', prompt: prepared.prompt });
  if (run.kind === 'failed') {
    return { kind: 'unavailable', reason: run.reason };
  }
  const decision = admitLensResult({
    raw: run.content,
    binding,
    manifestPaths: prepared.manifestPaths,
    changedLines: await ports.changedLines.read(record.target),
  });
  if (decision.kind === 'rejected') {
    return { kind: 'rejected', rejection: decision };
  }
  return settleAdmission(ports, request, decision.role);
};

const settleAdmission = async (
  ports: CapturePorts,
  request: LensSlotRequest,
  role: AdmittedRoleValue,
): Promise<CaptureLensOutcome> => {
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
