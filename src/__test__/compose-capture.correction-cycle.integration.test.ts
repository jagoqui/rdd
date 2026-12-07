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
import {
  CAUSAL_DISPOSITION_KEY,
  EVIDENCE_CLASS_KEY,
  FINDINGS_KEY,
  INSPECTION_KEY,
  PROOF_REFS_KEY,
  SUBJECT_HASH_KEY,
} from '#review-capture/domain/lens-result/lens-result.constants.ts';
import {
  FINDING_ID_KEY,
  OUTCOME_KEY,
  PROOF_REFS_KEY as REFUTER_PROOF_REFS_KEY,
  REFUTER_REQUEST_HASH_KEY,
  RESULTS_KEY,
} from '#review-capture/domain/refuter/refuter.constants.ts';
import {
  CORRECTION_REGRESSION_KEY,
  CORRECTION_TARGET_IDENTITY_KEY,
  EVIDENCE_KEY,
  FOLLOW_UPS_KEY,
  ORIGINAL_CRITERIA_KEY,
  PASSED_KEY,
  TARGETED_VALIDATION_REQUEST_HASH_KEY,
} from '#review-capture/domain/validator/validator.constants.ts';
import { createNodeExclusiveFileWriter } from '#shared/infrastructure/node-exclusive-file-writer/node-exclusive-file-writer.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';

afterAll(() => sandbox.cleanup());

const REASON_CODE_KEY = 'reason_code';
const clock = { now: () => new Date('2026-12-06T10:00:00.000Z') };
const HASH = /"request_hash":"(sha256:[0-9a-f]{64})"/u;
const TARGET = /"correction_target_identity":"(sha256:[0-9a-f]{64})"/u;
const FINDING = /"finding_id":"([^"]+)"/u;

const promptOf = (body: string): string => {
  const messages = Reflect.get(JSON.parse(body), 'messages');
  return String(Reflect.get(messages[0], 'content'));
};

const captured = (pattern: RegExp, text: string): string => {
  const found = pattern.exec(text)?.[1];
  if (found === undefined) {
    throw new TypeError(`the prompt does not carry ${pattern.source}`);
  }
  return found;
};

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

const blockerResult = (lens: string, subjectHash: string): string =>
  JSON.stringify({
    [INSPECTION_KEY]: { status: 'completed', paths: ['src/a.ts'] },
    [FINDINGS_KEY]: [
      {
        location: 'src/a.ts:1',
        severity: 'BLOCKER',
        claim: 'the constant changed and nothing proves the callers still hold',
        [PROOF_REFS_KEY]: ['diff: src/a.ts:1'],
        [EVIDENCE_CLASS_KEY]: 'deterministic',
        [CAUSAL_DISPOSITION_KEY]: 'introduced',
      },
    ],
    evidence: ['inspection: src/a.ts:1 reviewed against the frozen patch'],
    lens,
    [SUBJECT_HASH_KEY]: subjectHash,
  });

const refuterResult = (prompt: string): string =>
  JSON.stringify({
    [REFUTER_REQUEST_HASH_KEY]: captured(HASH, prompt),
    [RESULTS_KEY]: [
      {
        [FINDING_ID_KEY]: captured(FINDING, prompt),
        [OUTCOME_KEY]: 'corroborated',
        [REFUTER_PROOF_REFS_KEY]: ['diff: src/a.ts:1'],
      },
    ],
  });

const validatorResult = (prompt: string, outcome: 'passed' | 'failed'): string =>
  JSON.stringify({
    [TARGETED_VALIDATION_REQUEST_HASH_KEY]: captured(HASH, prompt),
    [CORRECTION_TARGET_IDENTITY_KEY]: captured(TARGET, prompt),
    [ORIGINAL_CRITERIA_KEY]: {
      [PASSED_KEY]: outcome === 'passed',
      [EVIDENCE_KEY]: ['src/a.ts:1 now holds the invariant'],
    },
    [CORRECTION_REGRESSION_KEY]: { [PASSED_KEY]: true, [EVIDENCE_KEY]: ['no other caller changed behavior'] },
    [FOLLOW_UPS_KEY]: [],
  });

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

describe('the correction cycle over a real repository', () => {
  it.each([
    ['passed', 'approved'],
    ['failed', 'escalated'],
  ] as const)('runs lens, refuter, plan, correction and a %s validation to %s', async (verdict, finalStatus) => {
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
    const refuterInput = firstInput(refuterStep);
    await expect(
      captureRefuter(ports, { lineage, phaseRevision: argumentOf(refuterInput, 'expected-revision') }),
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
    const validationInput = firstInput(validationStep);
    write(worktree, 'src/a.ts', 'export const a = 3;\n');

    await expect(
      captureValidation(ports, {
        lineage,
        phaseRevision: argumentOf(validationInput, 'expected-revision'),
        requestHash: argumentOf(validationInput, 'request-hash'),
      }),
    ).resolves.toMatchObject({ kind: 'captured', record: { status: finalStatus } });
    await expect(bound(worktree, { lineage })).resolves.toMatchObject(
      finalStatus === 'approved'
        ? { action: 'execute', [REASON_CODE_KEY]: 'approved_acknowledgement_required' }
        : { action: 'stop', [REASON_CODE_KEY]: 'unsupported_state_until_t7' },
    );
  });
});
