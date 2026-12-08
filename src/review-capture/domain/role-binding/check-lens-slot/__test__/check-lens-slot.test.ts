import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { checkLensSlot } from '#review-capture/domain/role-binding/check-lens-slot/check-lens-slot.ts';
import { computeSlotSubjectHash } from '#review-capture/domain/role-binding/compute-slot-subject-hash/compute-slot-subject-hash.ts';

vi.mock('#review-capture/domain/role-binding/compute-slot-subject-hash/compute-slot-subject-hash.ts');

const record = createCaptureRecord;
const request = {
  lineage: 'review-0123456789abcdef',
  phaseRevision: 'sha256:phase',
  lens: 'reliability' as const,
  order: 1,
  subjectHash: 'sha256:slot',
};
const taken = {
  role: 'lens' as const,
  lens: 'reliability' as const,
  order: 1,
  subjectHash: 's',
  artifactDigest: 'a',
  resultHash: 'r',
  value: {},
};

describe('checkLensSlot', () => {
  beforeEach(() => {
    vi.mocked(computeSlotSubjectHash).mockReturnValue('sha256:slot');
  });

  it('opens a selected slot that is bound to the current phase and not yet taken', () => {
    const current = record();

    expect(checkLensSlot(current, request)).toBe('open');
    expect(computeSlotSubjectHash).toHaveBeenCalledWith({
      lineage: 'review-0123456789abcdef',
      phaseRevision: 'sha256:phase',
      targetIdentity: current.target.identity,
      lens: 'reliability',
      order: 1,
    });
  });

  it.each([
    ['a record that is no longer reviewing', record({ status: 'correction_required' }), request],
    ['another phase revision', record(), { ...request, phaseRevision: 'sha256:old' }],
    ['a lens that is not selected at that order', record(), { ...request, order: 0 }],
    ['another subject hash', record(), { ...request, subjectHash: 'sha256:other' }],
  ])('refuses %s as a binding mismatch', (_name, current, asked) => {
    expect(checkLensSlot(current, asked)).toBe('capture_binding_mismatch');
  });

  it('reports a slot that already holds a result as unavailable', () => {
    const current = record({ capture: { ...record().capture, admittedRoles: [taken] } });

    expect(checkLensSlot(current, request)).toBe('slot_unavailable');
  });

  it('reports a slot declared unachievable as unavailable', () => {
    const current = record({
      capture: { ...record().capture, unachievable: [{ lens: 'reliability', order: 1, reason: 'timeout' }] },
    });

    expect(checkLensSlot(current, request)).toBe('slot_unavailable');
  });

  it('keeps a result of another slot from taking this one', () => {
    const current = record({ capture: { ...record().capture, admittedRoles: [{ ...taken, order: 0, lens: 'risk' }] } });

    expect(checkLensSlot(current, request)).toBe('open');
  });
});
