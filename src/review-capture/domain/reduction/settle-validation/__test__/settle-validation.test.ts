import type { AdmittedRoleValue } from '#review-capture/domain/admission/admission.model.ts';
import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import type { RecordCapture, RecordCorrection } from '#review-capture/domain/capture-record/capture-record.model.ts';
import { settleValidation } from '#review-capture/domain/reduction/settle-validation/settle-validation.ts';

const correction: RecordCorrection = {
  proposedLines: 3,
  snapshot: 'sha256:fix',
  actualLines: 2,
  fixDeltaHash: 'sha256:delta',
};
const role: AdmittedRoleValue = {
  role: 'validator',
  order: 0,
  subjectHash: 'sha256:request',
  artifactDigest: 'a',
  resultHash: 'r',
  value: {},
};
const lensRole: AdmittedRoleValue = { ...role, role: 'lens', lens: 'risk' };
const capturedWith = (overrides: Partial<RecordCapture> = {}): RecordCapture => ({
  ...createCaptureRecord({ status: 'correction_required' }).capture,
  phaseEpoch: 2,
  admittedRoles: [lensRole],
  fixFindingIds: ['R3-001'],
  correction: { proposedLines: 3 },
  ...overrides,
});
const settle = (capture: RecordCapture, outcome: Parameters<typeof settleValidation>[0]['outcome']) =>
  settleValidation({ capture, outcome, acknowledgementToken: 'TOKEN' });

describe('settleValidation a passed verdict', () => {
  it('approves with the acknowledgement token in the same update', () => {
    const capture = capturedWith();

    expect(settle(capture, { kind: 'verdict', outcome: 'passed', role, correction })).toEqual({
      kind: 'update',
      update: {
        status: 'approved',
        capture: { ...capture, admittedRoles: [lensRole, role], correction },
        acknowledgementToken: 'TOKEN',
      },
    });
  });

  it('approves even when inconclusive attempts were already recorded', () => {
    const capture = capturedWith({ validatorAttempts: ['d1', 'd2', 'd3'] });

    expect(settle(capture, { kind: 'verdict', outcome: 'passed', role, correction })).toMatchObject({
      kind: 'update',
      update: { status: 'approved', acknowledgementToken: 'TOKEN' },
    });
  });
});

describe('settleValidation a failed verdict and an over budget correction', () => {
  it('escalates a failed verdict without a token and keeps the admitted role', () => {
    const capture = capturedWith();

    expect(settle(capture, { kind: 'verdict', outcome: 'failed', role, correction })).toEqual({
      kind: 'update',
      update: { status: 'escalated', capture: { ...capture, admittedRoles: [lensRole, role], correction } },
    });
  });

  it('escalates an over budget correction without any validator role', () => {
    const capture = capturedWith();

    expect(settle(capture, { kind: 'over_budget', correction })).toEqual({
      kind: 'update',
      update: { status: 'escalated', capture: { ...capture, correction } },
    });
  });
});

describe('settleValidation an inconclusive attempt', () => {
  it('records the first digest and keeps the correction required', () => {
    const capture = capturedWith();

    expect(settle(capture, { kind: 'inconclusive', attemptDigest: 'd1' })).toEqual({
      kind: 'update',
      update: { status: 'correction_required', capture: { ...capture, validatorAttempts: ['d1'] } },
    });
  });

  it('records a third distinct digest', () => {
    const capture = capturedWith({ validatorAttempts: ['d1', 'd2'] });

    expect(settle(capture, { kind: 'inconclusive', attemptDigest: 'd3' })).toMatchObject({
      kind: 'update',
      update: { capture: { validatorAttempts: ['d1', 'd2', 'd3'] } },
    });
  });

  it.each([['d1'], ['d3']])('writes nothing for a replay of the recorded digest %s', (attemptDigest) => {
    const capture = capturedWith({ validatorAttempts: ['d1', 'd2', 'd3'] });

    expect(settle(capture, { kind: 'inconclusive', attemptDigest })).toEqual({ kind: 'unchanged' });
  });

  it('refuses a fourth distinct digest as exhausted', () => {
    const capture = capturedWith({ validatorAttempts: ['d1', 'd2', 'd3'] });

    expect(settle(capture, { kind: 'inconclusive', attemptDigest: 'd4' })).toEqual({ kind: 'exhausted' });
  });
});
