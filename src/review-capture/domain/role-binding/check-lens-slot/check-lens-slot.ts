import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';
import { computeSlotSubjectHash } from '#review-capture/domain/role-binding/compute-slot-subject-hash/compute-slot-subject-hash.ts';
import type { LensSlotCheck, LensSlotRequest } from '#review-capture/domain/role-binding/role-binding.model.ts';

const isTaken = ({ capture }: CaptureRecord, { lens, order }: LensSlotRequest): boolean =>
  capture.admittedRoles.some((role) => role.role === 'lens' && role.lens === lens && role.order === order) ||
  capture.unachievable.some((slot) => slot.lens === lens && slot.order === order);

const isBoundTo = (record: CaptureRecord, request: LensSlotRequest): boolean =>
  record.status === 'reviewing' &&
  record.phaseRevision === request.phaseRevision &&
  record.lenses[request.order] === request.lens &&
  computeSlotSubjectHash({
    lineage: record.lineage,
    phaseRevision: record.phaseRevision,
    targetIdentity: record.target.identity,
    lens: request.lens,
    order: request.order,
  }) === request.subjectHash;

export const checkLensSlot = (record: CaptureRecord, request: LensSlotRequest): LensSlotCheck => {
  if (!isBoundTo(record, request)) {
    return 'capture_binding_mismatch';
  }
  return isTaken(record, request) ? 'slot_unavailable' : 'open';
};
