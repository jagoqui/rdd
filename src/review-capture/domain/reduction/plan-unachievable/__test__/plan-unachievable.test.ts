import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import type { UnachievableSlot } from '#review-capture/domain/capture-record/capture-record.model.ts';
import type { UnachievableIntent } from '#review-capture/domain/reduction/plan-unachievable/plan-unachievable.model.ts';
import { planUnachievable } from '#review-capture/domain/reduction/plan-unachievable/plan-unachievable.ts';
import { checkLensSlot } from '#review-capture/domain/role-binding/check-lens-slot/check-lens-slot.ts';

vi.mock('#review-capture/domain/role-binding/check-lens-slot/check-lens-slot.ts');

const request = {
  lineage: 'review-0123456789abcdef',
  phaseRevision: 'sha256:phase',
  lens: 'reliability' as const,
  order: 1,
  subjectHash: 'sha256:slot',
};
const declared: UnachievableSlot = { lens: 'reliability', order: 1, reason: 'timeout', detail: 'twice' };
const other: UnachievableSlot = { lens: 'risk', order: 0, reason: 'offline' };
const declare = (reason: string, detail?: string): UnachievableIntent => ({
  kind: 'declare',
  reason,
  ...(detail === undefined ? {} : { detail }),
});
const withdraw: UnachievableIntent = { kind: 'withdraw' };
const recordWith = (...unachievable: ReadonlyArray<UnachievableSlot>) => {
  const base = createCaptureRecord();
  return createCaptureRecord({ capture: { ...base.capture, unachievable } });
};

describe('planUnachievable binding', () => {
  it.each([declare('timeout'), withdraw])('refuses a request that is not bound to the record: %j', (intent) => {
    vi.mocked(checkLensSlot).mockReturnValue('capture_binding_mismatch');
    const record = recordWith(declared);

    expect(planUnachievable({ record, request, intent })).toEqual({
      kind: 'refused',
      reason: 'capture_binding_mismatch',
    });
    expect(checkLensSlot).toHaveBeenCalledWith(record, request);
  });
});

describe('planUnachievable declare an open slot', () => {
  beforeEach(() => {
    vi.mocked(checkLensSlot).mockReturnValue('open');
  });

  it('appends the declaration and keeps the record reviewing', () => {
    const record = recordWith(other);

    expect(planUnachievable({ record, request, intent: declare('timeout', 'twice') })).toEqual({
      kind: 'write',
      update: { status: 'reviewing', capture: { ...record.capture, unachievable: [other, declared] } },
    });
  });

  it('omits the detail when none is given', () => {
    const plan = planUnachievable({ record: recordWith(), request, intent: declare('timeout') });

    expect(plan).toMatchObject({
      kind: 'write',
      update: { capture: { unachievable: [{ lens: 'reliability', order: 1, reason: 'timeout' }] } },
    });
    expect(plan.kind === 'write' && 'detail' in (plan.update.capture.unachievable[0] ?? {})).toBe(false);
  });

  it('keeps the other parts of the capture untouched', () => {
    const base = createCaptureRecord();
    const record = createCaptureRecord({ capture: { ...base.capture, phaseEpoch: 3, validatorAttempts: ['d'] } });

    expect(planUnachievable({ record, request, intent: declare('timeout') })).toMatchObject({
      update: { capture: { phaseEpoch: 3, validatorAttempts: ['d'] } },
    });
  });

  it.each([
    ['an empty reason', declare('')],
    ['a blank reason', declare(' \t\n')],
    ['a detail over 512 bytes', declare('timeout', 'a'.repeat(513))],
    ['a detail over 512 bytes in UTF-8', declare('timeout', 'é'.repeat(257))],
  ])('refuses %s', (_name, intent) => {
    expect(planUnachievable({ record: recordWith(), request, intent })).toEqual({
      kind: 'refused',
      reason: 'invalid_unachievable_declaration',
    });
  });

  it.each([
    ['a detail of exactly 512 bytes', declare('timeout', 'a'.repeat(512))],
    ['a detail of 512 bytes in UTF-8', declare('timeout', 'é'.repeat(256))],
    ['an empty detail', declare('timeout', '')],
  ])('accepts %s', (_name, intent) => {
    expect(planUnachievable({ record: recordWith(), request, intent })).toMatchObject({ kind: 'write' });
  });
});

describe('planUnachievable declare a taken slot', () => {
  beforeEach(() => {
    vi.mocked(checkLensSlot).mockReturnValue('slot_unavailable');
  });

  it('leaves an identical declaration as it is', () => {
    expect(planUnachievable({ record: recordWith(declared), request, intent: declare('timeout', 'twice') })).toEqual({
      kind: 'unchanged',
    });
  });

  it('leaves an identical declaration without detail as it is', () => {
    const bare = { lens: 'reliability' as const, order: 1, reason: 'timeout' };

    expect(planUnachievable({ record: recordWith(bare), request, intent: declare('timeout') })).toEqual({
      kind: 'unchanged',
    });
  });

  it.each([
    ['another reason', declare('quota', 'twice')],
    ['another detail', declare('timeout', 'once')],
    ['a missing detail', declare('timeout')],
  ])('refuses %s for a declared slot', (_name, intent) => {
    expect(planUnachievable({ record: recordWith(declared), request, intent })).toEqual({
      kind: 'refused',
      reason: 'slot_unavailable',
    });
  });

  it('refuses an added detail for a declared slot without detail', () => {
    const bare = { lens: 'reliability' as const, order: 1, reason: 'timeout' };

    expect(planUnachievable({ record: recordWith(bare), request, intent: declare('timeout', 'twice') })).toEqual({
      kind: 'refused',
      reason: 'slot_unavailable',
    });
  });

  it('refuses a slot that already holds a result', () => {
    expect(planUnachievable({ record: recordWith(other), request, intent: declare('timeout') })).toEqual({
      kind: 'refused',
      reason: 'slot_unavailable',
    });
  });

  it('refuses an invalid declaration before looking at the slot holder', () => {
    expect(planUnachievable({ record: recordWith(declared), request, intent: declare('') })).toEqual({
      kind: 'refused',
      reason: 'invalid_unachievable_declaration',
    });
  });
});

describe('planUnachievable withdraw', () => {
  it('removes the matching declaration and keeps the others', () => {
    vi.mocked(checkLensSlot).mockReturnValue('slot_unavailable');
    const record = recordWith(other, declared);

    expect(planUnachievable({ record, request, intent: withdraw })).toEqual({
      kind: 'write',
      update: { status: 'reviewing', capture: { ...record.capture, unachievable: [other] } },
    });
  });

  it('leaves an open slot without declaration as it is', () => {
    vi.mocked(checkLensSlot).mockReturnValue('open');

    expect(planUnachievable({ record: recordWith(other), request, intent: withdraw })).toEqual({ kind: 'unchanged' });
  });

  it('refuses a slot that holds a result', () => {
    vi.mocked(checkLensSlot).mockReturnValue('slot_unavailable');

    expect(planUnachievable({ record: recordWith(other), request, intent: withdraw })).toEqual({
      kind: 'refused',
      reason: 'slot_unavailable',
    });
  });
});
