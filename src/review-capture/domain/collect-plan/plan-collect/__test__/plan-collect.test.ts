import type { AdmittedRoleValue } from '#review-capture/domain/admission/admission.model.ts';
import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import type { UnachievableSlot } from '#review-capture/domain/capture-record/capture-record.model.ts';
import { planCollect } from '#review-capture/domain/collect-plan/plan-collect/plan-collect.ts';
import { planCorrection } from '#review-capture/domain/collect-plan/plan-correction/plan-correction.ts';
import { computeSlotSubjectHash } from '#review-capture/domain/role-binding/compute-slot-subject-hash/compute-slot-subject-hash.ts';

vi.mock('#review-capture/domain/collect-plan/plan-correction/plan-correction.ts');
vi.mock('#review-capture/domain/role-binding/compute-slot-subject-hash/compute-slot-subject-hash.ts');

const role = (overrides: Partial<AdmittedRoleValue>): AdmittedRoleValue => ({
  role: 'lens',
  lens: 'risk',
  order: 0,
  subjectHash: 's',
  artifactDigest: 'a',
  resultHash: 'r',
  value: {},
  ...overrides,
});
const withCapture = (
  admittedRoles: ReadonlyArray<AdmittedRoleValue>,
  unachievable: ReadonlyArray<UnachievableSlot> = [],
) =>
  createCaptureRecord({
    capture: { phaseEpoch: 0, admittedRoles, fixFindingIds: [], validatorAttempts: [], unachievable },
  });

describe('planCollect while reviewing', () => {
  beforeEach(() => {
    vi.mocked(computeSlotSubjectHash).mockImplementation(({ order }) => `sha256:slot-${order}`);
  });

  it('offers one capture input per open slot in selected order, bound to the phase revision', () => {
    const record = createCaptureRecord({ agent: 'claude-code' });

    expect(planCollect(record)).toEqual({
      kind: 'collect',
      reason: 'reviewer_results_required',
      phaseRevision: record.phaseRevision,
      inputs: [
        {
          role: 'lens',
          lens: 'risk',
          order: 0,
          operation: 'review.capture-result',
          arguments: [
            { name: 'lineage', value: record.lineage },
            { name: 'target', value: record.target.identity },
            { name: 'expected-revision', value: record.phaseRevision },
            { name: 'lens', value: 'risk' },
            { name: 'order', value: '0' },
            { name: 'subject-hash', value: 'sha256:slot-0' },
            { name: 'agent', value: 'claude-code' },
          ],
        },
        expect.objectContaining({ lens: 'reliability', order: 1 }),
      ],
    });
  });

  it('omits the agent argument when the record has none', () => {
    const plan = planCollect(createCaptureRecord());

    expect(plan).toMatchObject({ kind: 'collect' });
    expect(JSON.stringify(plan)).not.toContain('"agent"');
  });

  it('does not offer a slot that already holds a result or is declared unachievable', () => {
    const record = withCapture([role({})]);

    expect(planCollect(record)).toMatchObject({
      kind: 'collect',
      inputs: [expect.objectContaining({ lens: 'reliability', order: 1 })],
    });

    const declared = withCapture([role({})], [{ lens: 'reliability', order: 1, reason: 'timeout' }]);

    expect(planCollect(declared)).toEqual({
      kind: 'stop',
      reason: 'unachievable_lens_slot',
      phaseRevision: declared.phaseRevision,
    });
  });
});

describe('planCollect when every lens slot is settled', () => {
  beforeEach(() => {
    vi.mocked(computeSlotSubjectHash).mockImplementation(({ order }) => `sha256:slot-${order}`);
  });

  it('offers the refuter batch once every lens holds a result', () => {
    const record = withCapture([role({}), role({ lens: 'reliability', order: 1 })]);

    expect(planCollect(record)).toEqual({
      kind: 'collect',
      reason: 'provider_refuter_required',
      phaseRevision: record.phaseRevision,
      inputs: [
        {
          role: 'refuter',
          operation: 'review.capture-refuter',
          arguments: [
            { name: 'lineage', value: record.lineage },
            { name: 'target', value: record.target.identity },
            { name: 'expected-revision', value: record.phaseRevision },
          ],
        },
      ],
    });
  });

  it('stops natively when every lens and the refuter hold a result but the record is still reviewing', () => {
    const record = withCapture([
      role({}),
      role({ lens: 'reliability', order: 1 }),
      role({ role: 'refuter', order: 0 }),
    ]);

    expect(planCollect(record)).toEqual({
      kind: 'stop',
      reason: 'native_stop_required',
      phaseRevision: record.phaseRevision,
    });
  });

  it('plans nothing for a record that is not reviewing', () => {
    expect(planCollect(createCaptureRecord({ status: 'approved' }))).toBeUndefined();
  });
});

describe('planCollect after the lens phase', () => {
  it('delegates a correction_required record to the correction planner', () => {
    const record = createCaptureRecord({ status: 'correction_required' });
    const plan = { kind: 'stop' as const, reason: 'correction_request_unavailable' as const, phaseRevision: 'p' };
    vi.mocked(planCorrection).mockReturnValue(plan);

    expect(planCollect(record)).toBe(plan);
    expect(planCorrection).toHaveBeenCalledWith(record);
  });
});
