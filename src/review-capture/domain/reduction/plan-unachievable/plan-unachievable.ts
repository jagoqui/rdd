import type { UnachievableSlot } from '#review-capture/domain/capture-record/capture-record.model.ts';
import { MAX_UNACHIEVABLE_DETAIL_BYTES } from '#review-capture/domain/reduction/plan-unachievable/plan-unachievable.constants.ts';
import type {
  UnachievablePlan,
  UnachievablePlanInput,
} from '#review-capture/domain/reduction/plan-unachievable/plan-unachievable.model.ts';
import { checkLensSlot } from '#review-capture/domain/role-binding/check-lens-slot/check-lens-slot.ts';

type Declaration = Omit<Extract<UnachievablePlanInput['intent'], { kind: 'declare' }>, 'kind'>;

const isSlotOf =
  ({ lens, order }: UnachievablePlanInput['request']) =>
  (slot: UnachievableSlot): boolean =>
    slot.lens === lens && slot.order === order;

const isValid = ({ reason, detail }: Declaration): boolean =>
  reason.trim() !== '' && (detail === undefined || Buffer.byteLength(detail, 'utf8') <= MAX_UNACHIEVABLE_DETAIL_BYTES);

const isSame = (slot: UnachievableSlot, { reason, detail }: Declaration): boolean =>
  slot.reason === reason && slot.detail === detail;

const withSlots = (
  { record }: UnachievablePlanInput,
  unachievable: ReadonlyArray<UnachievableSlot>,
): UnachievablePlan => ({
  kind: 'write',
  update: { status: 'reviewing', capture: { ...record.capture, unachievable } },
});

const planDeclare = (input: UnachievablePlanInput, declaration: Declaration, isOpen: boolean): UnachievablePlan => {
  if (!isValid(declaration)) {
    return { kind: 'refused', reason: 'invalid_unachievable_declaration' };
  }
  const { lens, order } = input.request;
  if (isOpen) {
    const { reason, detail } = declaration;
    const slot = { lens, order, reason, ...(detail === undefined ? {} : { detail }) };
    return withSlots(input, [...input.record.capture.unachievable, slot]);
  }
  const stored = input.record.capture.unachievable.find(isSlotOf(input.request));
  return stored !== undefined && isSame(stored, declaration)
    ? { kind: 'unchanged' }
    : { kind: 'refused', reason: 'slot_unavailable' };
};

const planWithdraw = (input: UnachievablePlanInput, isOpen: boolean): UnachievablePlan => {
  const { unachievable } = input.record.capture;
  const isTarget = isSlotOf(input.request);
  if (unachievable.some(isTarget)) {
    return withSlots(
      input,
      unachievable.filter((slot) => !isTarget(slot)),
    );
  }
  return isOpen ? { kind: 'unchanged' } : { kind: 'refused', reason: 'slot_unavailable' };
};

export const planUnachievable = (input: UnachievablePlanInput): UnachievablePlan => {
  const slot = checkLensSlot(input.record, input.request);
  if (slot === 'capture_binding_mismatch') {
    return { kind: 'refused', reason: slot };
  }
  const { intent } = input;
  return intent.kind === 'declare' ? planDeclare(input, intent, slot === 'open') : planWithdraw(input, slot === 'open');
};
