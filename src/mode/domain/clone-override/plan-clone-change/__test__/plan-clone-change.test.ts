import type { CloneChangeRequest } from '#mode/domain/clone-override/clone-override.model.ts';
import { createOverrideRecord } from '#mode/domain/clone-override/create-override-record/create-override-record.ts';
import { planCloneChange } from '#mode/domain/clone-override/plan-clone-change/plan-clone-change.ts';
import { createOverrideRecordFixture, REVISION_A, REVISION_B } from '#testing/mocks/override-record.mock.ts';

vi.mock('#mode/domain/clone-override/create-override-record/create-override-record.ts');

const RECORDED_AT = new Date('2026-12-06T10:20:30.456Z');
const offHead = { kind: 'record', record: createOverrideRecordFixture({ generation: 4, mode: 'off' }) } as const;
const inheritHead = {
  kind: 'record',
  record: createOverrideRecordFixture({ generation: 4, mode: 'inherit' }),
} as const;
const request = (overrides: Partial<CloneChangeRequest>): CloneChangeRequest => ({
  head: { kind: 'empty' },
  mode: 'off',
  globalIsOff: false,
  recordedAt: RECORDED_AT,
  ...overrides,
});

describe('planCloneChange', () => {
  beforeEach(() => {
    vi.mocked(createOverrideRecord).mockImplementation((unsigned) => ({ ...unsigned, recordedAt: 't', revision: 'r' }));
  });

  it('refuses a clone that is not inside a git repository', () => {
    expect(planCloneChange(request({ head: { kind: 'no-repository' } }))).toEqual({
      kind: 'refuse',
      reason: 'clone_mode_unavailable',
    });
  });

  it('publishes the first generation of a disable without a predecessor', () => {
    expect(planCloneChange(request({}))).toEqual({
      kind: 'publish',
      record: { generation: 1, mode: 'off', recordedAt: 't', revision: 'r' },
    });
    expect(createOverrideRecord).toHaveBeenCalledWith({ generation: 1, mode: 'off' }, RECORDED_AT);
  });

  it('publishes the next generation chained to the current revision when the expected revision matches', () => {
    const plan = planCloneChange(request({ head: inheritHead, expectedRevision: ` ${REVISION_A} ` }));

    expect(plan).toMatchObject({ kind: 'publish', record: { generation: 5, previousRevision: REVISION_A } });
  });

  it('defaults the expected revision to the current head', () => {
    expect(planCloneChange(request({ head: offHead, mode: 'inherit' }))).toMatchObject({
      kind: 'publish',
      record: { generation: 5, mode: 'inherit', previousRevision: REVISION_A },
    });
  });

  it.each([
    ['a stale revision', { head: offHead, mode: 'inherit', expectedRevision: REVISION_B }],
    ['a revision when there is no record', { expectedRevision: REVISION_A }],
    ['no revision when a record exists', { head: offHead, mode: 'inherit', expectedRevision: '' }],
  ] as const)('refuses %s as a revision mismatch', (_, overrides) => {
    expect(planCloneChange(request(overrides))).toEqual({ kind: 'refuse', reason: 'clone_mode_revision_mismatch' });
  });

  it('refuses to clear the clone override while the global level keeps RDD off', () => {
    expect(planCloneChange(request({ head: offHead, mode: 'inherit', globalIsOff: true }))).toEqual({
      kind: 'refuse',
      reason: 'rdd_disabled',
    });
  });

  it.each([
    ['disabling an already disabled clone', { head: offHead, mode: 'off' }],
    ['enabling a clone without an override', { mode: 'inherit' }],
    ['enabling a clone that already inherits', { head: inheritHead, mode: 'inherit' }],
  ] as const)('keeps the head when %s', (_, overrides) => {
    expect(planCloneChange(request(overrides))).toEqual({ kind: 'keep' });
    expect(createOverrideRecord).not.toHaveBeenCalled();
  });

  it('repairs a corrupt head with a new generation and no predecessor', () => {
    const plan = planCloneChange(request({ head: { kind: 'corrupt', generation: 7 }, mode: 'off' }));

    expect(plan).toEqual({ kind: 'publish', record: { generation: 8, mode: 'off', recordedAt: 't', revision: 'r' } });
  });

  it('refuses once the generation space is exhausted', () => {
    const head = { kind: 'corrupt', generation: 999_999_999 } as const;

    expect(planCloneChange(request({ head }))).toEqual({ kind: 'refuse', reason: 'clone_mode_generation_exhausted' });
  });
});
