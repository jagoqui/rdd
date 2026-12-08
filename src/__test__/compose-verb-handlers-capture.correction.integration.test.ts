import { bound } from '#__test__/compose-review.harness.ts';
import {
  inputFlags,
  reachCorrectionPlan,
  reachValidation,
  sandbox,
} from '#__test__/compose-verb-handlers-capture.fixture.ts';

afterAll(() => sandbox.cleanup());

const REASON_CODE_KEY = 'reason_code';
const REFUSED = 'rdd.review-capture-refused/v1';
const WRONG = `sha256:${'0'.repeat(64)}`;

describe('capture-refuter and capture-correction-plan over a real repository', () => {
  it('captures the refuter claims, then plans the correction lines', async () => {
    const { worktree, lineage, handlers, planFlags } = await reachCorrectionPlan([]);

    expect(planFlags).toHaveProperty('request-hash');
    await expect(
      handlers['capture-correction-plan']({ flags: { ...planFlags, 'correction-lines': '2' } }),
    ).resolves.toMatchObject({
      isError: false,
      body: {
        operation: 'review/capture-correction-plan',
        outcome: 'planned',
        lineage_id: lineage,
        state: 'correction_required',
      },
    });
    await expect(bound(worktree, { lineage })).resolves.toMatchObject({
      [REASON_CODE_KEY]: 'targeted_validation_required',
    });
  });

  it('refuses a refuter binding with a wrong revision or target and a finished refuter slot', async () => {
    const { worktree, lineage, handlers } = await reachCorrectionPlan([]);
    const next = inputFlags(await bound(worktree, { lineage }));

    await expect(handlers['capture-refuter']({ flags: next })).resolves.toMatchObject({
      isError: true,
      body: { schema: REFUSED, operation: 'review/capture-refuter', reason: 'capture_binding_mismatch' },
    });
    await expect(handlers['capture-refuter']({ flags: { ...next, target: WRONG } })).resolves.toMatchObject({
      isError: true,
      body: { reason: 'capture_binding_mismatch' },
    });
  });

  it.each([
    ['not a number', 'two', 'rdd.review-capture-rejected/v1', 'not_integer'],
    ['fractional', '1.5', 'rdd.review-capture-rejected/v1', 'not_integer'],
    ['zero', '0', 'rdd.review-capture-rejected/v1', 'not_positive'],
    ['negative', '-3', 'rdd.review-capture-rejected/v1', 'not_positive'],
    ['over the budget', '999999', REFUSED, 'correction_budget_exceeded'],
  ])('answers correction-lines %s as an error and keeps the plan open', async (_name, lines, schema, reason) => {
    const { worktree, lineage, handlers, planFlags } = await reachCorrectionPlan([]);

    await expect(
      handlers['capture-correction-plan']({ flags: { ...planFlags, 'correction-lines': lines } }),
    ).resolves.toMatchObject({
      isError: true,
      body: { schema, reason },
    });
    await expect(bound(worktree, { lineage })).resolves.toMatchObject({
      [REASON_CODE_KEY]: 'correction_plan_required',
    });
  });

  it.each([
    ['request hash', { 'request-hash': WRONG }],
    ['revision', { 'expected-revision': WRONG }],
    ['target', { target: WRONG }],
  ])('refuses a correction plan with a wrong %s', async (_name, wrong) => {
    const { handlers, planFlags } = await reachCorrectionPlan([]);

    await expect(
      handlers['capture-correction-plan']({ flags: { ...planFlags, 'correction-lines': '2', ...wrong } }),
    ).resolves.toMatchObject({ isError: true, body: { reason: 'capture_binding_mismatch' } });
  });
});

describe('capture-validation over a real repository', () => {
  it.each([
    ['passed', 'approved'],
    ['failed', 'escalated'],
  ] as const)('captures a %s verdict and settles the review as %s', async (verdict, state) => {
    const { handlers, validationFlags, lineage } = await reachValidation(verdict);

    await expect(handlers['capture-validation']({ flags: validationFlags })).resolves.toMatchObject({
      isError: false,
      body: { operation: 'review/capture-validation', outcome: 'captured', lineage_id: lineage, state },
    });
  });

  it('answers a rejected wire as an error and leaves the review waiting for its validation', async () => {
    const { worktree, lineage, handlers, validationFlags } = await reachValidation('garbled');

    await expect(handlers['capture-validation']({ flags: validationFlags })).resolves.toMatchObject({
      isError: true,
      body: { schema: 'rdd.review-capture-rejected/v1', operation: 'review/capture-validation', outcome: 'rejected' },
    });
    await expect(bound(worktree, { lineage })).resolves.toMatchObject({
      [REASON_CODE_KEY]: 'targeted_validation_required',
    });
  });

  it.each([
    ['request hash', { 'request-hash': WRONG }],
    ['revision', { 'expected-revision': WRONG }],
    ['target', { target: WRONG }],
  ])('refuses a validation with a wrong %s and leaves the review waiting', async (_name, wrong) => {
    const { worktree, lineage, handlers, validationFlags } = await reachValidation('passed');

    await expect(handlers['capture-validation']({ flags: { ...validationFlags, ...wrong } })).resolves.toMatchObject({
      isError: true,
      body: { schema: REFUSED, reason: 'capture_binding_mismatch' },
    });
    await expect(bound(worktree, { lineage })).resolves.toMatchObject({
      [REASON_CODE_KEY]: 'targeted_validation_required',
    });
  });
});
