import { blockerResult, promptOf, refuterResult, validatorResult } from '#__test__/compose-capture.replies.ts';
import {
  argumentValue,
  bound,
  newRepository,
  REVIEWER_ENV,
  sandbox,
  start,
  write,
} from '#__test__/compose-review.harness.ts';
import { createCapturePorts } from '#compose-capture.ts';
import { captureCorrectionPlan } from '#review-capture/application/capture/capture-correction-plan/capture-correction-plan.ts';
import { captureLens } from '#review-capture/application/capture/capture-lens/capture-lens.ts';
import { captureRefuter } from '#review-capture/application/capture/capture-refuter/capture-refuter.ts';
import { captureValidation } from '#review-capture/application/capture/capture-validation/capture-validation.ts';
import { createNodeExclusiveFileWriter } from '#shared/infrastructure/node-exclusive-file-writer/node-exclusive-file-writer.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';

afterAll(() => sandbox.cleanup());

const REASON_CODE_KEY = 'reason_code';
const clock = { now: () => new Date('2026-12-06T10:00:00.000Z') };
const argumentOf = (input: object, name: string): string => {
  const args = Reflect.get(input, 'arguments');
  const found = Array.isArray(args) ? args.find((entry) => Reflect.get(entry, 'name') === name) : undefined;
  const value = found === undefined ? undefined : Reflect.get(found, 'value');
  if (typeof value !== 'string') {
    throw new TypeError(`missing collect argument ${name}`);
  }
  return value;
};

const firstInput = (collected: object): object => {
  const inputs = Reflect.get(collected, 'inputs');
  return Array.isArray(inputs) ? inputs[0] : {};
};

const buildPorts = (worktree: string, replies: Array<(prompt: string) => string>) => {
  const fetchStub: typeof fetch = async (_input, init) => {
    const reply = replies.shift();
    const content = reply === undefined ? 'no reply scripted' : reply(promptOf(String(init?.body ?? '')));
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
  };
  return createCapturePorts({
    fs: createNodeRepositoryFs(),
    writer: createNodeExclusiveFileWriter(),
    env: REVIEWER_ENV,
    homeDir: sandbox.makeTempDir('rdd-home-'),
    worktree,
    clock,
    fetch: fetchStub,
  });
};

const reachCorrection = async () => {
  const worktree = newRepository();
  write(worktree, 'src/a.ts', 'export const a = 2;\n');
  const lineage = argumentValue(await start(worktree, { consent: 'granted' }), 'lineage');
  const slot = firstInput(await bound(worktree, { lineage }));
  const lens = String(Reflect.get(slot, 'lens'));
  const subjectHash = argumentOf(slot, 'subject-hash');
  return { worktree, lineage, slot, lens, subjectHash };
};

const reachValidation = async (verdict: 'passed' | 'failed') => {
  const { worktree, lineage, slot, lens, subjectHash } = await reachCorrection();
  const ports = await buildPorts(worktree, [
    () => blockerResult(lens, subjectHash),
    refuterResult,
    (prompt) => validatorResult(prompt, verdict),
  ]);
  await captureLens(ports, {
    lineage,
    phaseRevision: argumentOf(slot, 'expected-revision'),
    lens: lens === 'risk' ? 'risk' : 'reliability',
    order: Number(Reflect.get(slot, 'order')),
    subjectHash,
  });
  const refuterStep = await bound(worktree, { lineage });
  expect(refuterStep).toMatchObject({ action: 'collect', [REASON_CODE_KEY]: 'provider_refuter_required' });
  await expect(
    captureRefuter(ports, { lineage, phaseRevision: argumentOf(firstInput(refuterStep), 'expected-revision') }),
  ).resolves.toMatchObject({ kind: 'captured', record: { status: 'correction_required' } });
  const planStep = await bound(worktree, { lineage });
  expect(planStep).toMatchObject({ action: 'collect', [REASON_CODE_KEY]: 'correction_plan_required' });
  const planInput = firstInput(planStep);
  await expect(
    captureCorrectionPlan(ports, {
      lineage,
      phaseRevision: argumentOf(planInput, 'expected-revision'),
      requestHash: argumentOf(planInput, 'request-hash'),
      correctionLines: 2,
    }),
  ).resolves.toMatchObject({ kind: 'planned' });
  const validationStep = await bound(worktree, { lineage });
  expect(validationStep).toMatchObject({ action: 'collect', [REASON_CODE_KEY]: 'targeted_validation_required' });
  write(worktree, 'src/a.ts', 'export const a = 3;\n');
  const input = firstInput(validationStep);
  return {
    worktree,
    lineage,
    ports,
    phaseRevision: argumentOf(input, 'expected-revision'),
    requestHash: argumentOf(input, 'request-hash'),
  };
};

describe('the correction cycle over a real repository', () => {
  it.each([
    ['passed', 'approved'],
    ['failed', 'escalated'],
  ] as const)('runs lens, refuter, plan, correction and a %s validation to %s', async (verdict, finalStatus) => {
    const { worktree, lineage, ports, phaseRevision, requestHash } = await reachValidation(verdict);

    await expect(captureValidation(ports, { lineage, phaseRevision, requestHash })).resolves.toMatchObject({
      kind: 'captured',
      record: { status: finalStatus },
    });
    await expect(bound(worktree, { lineage })).resolves.toMatchObject(
      finalStatus === 'approved'
        ? { action: 'execute', [REASON_CODE_KEY]: 'approved_acknowledgement_required' }
        : { action: 'stop', [REASON_CODE_KEY]: 'manual_intervention_required' },
    );
  });

  it('refuses a forged request hash and leaves the review waiting for its validation', async () => {
    const { worktree, lineage, ports, phaseRevision } = await reachValidation('passed');

    await expect(
      captureValidation(ports, { lineage, phaseRevision, requestHash: `sha256:${'f'.repeat(64)}` }),
    ).resolves.toEqual({ kind: 'refused', reason: 'capture_binding_mismatch' });
    await expect(bound(worktree, { lineage })).resolves.toMatchObject({
      action: 'collect',
      [REASON_CODE_KEY]: 'targeted_validation_required',
    });
  });
});
