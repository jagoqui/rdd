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
import { captureLens } from '#review-capture/application/capture/capture-lens/capture-lens.ts';
import {
  FINDINGS_KEY,
  INSPECTION_KEY,
  SUBJECT_HASH_KEY,
} from '#review-capture/domain/lens-result/lens-result.constants.ts';
import { createNodeExclusiveFileWriter } from '#shared/infrastructure/node-exclusive-file-writer/node-exclusive-file-writer.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';

afterAll(() => sandbox.cleanup());

const REASON_CODE_KEY = 'reason_code';
const clock = { now: () => new Date('2026-12-06T10:00:00.000Z') };

const completion = (content: string): Response =>
  new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });

const portsWith = (worktree: string, reply: (body: string) => string) => {
  const calls: Array<{ readonly url: string; readonly body: string }> = [];
  const fetchStub: typeof fetch = async (input, init) => {
    const body = String(init?.body ?? '');
    calls.push({ url: String(input), body });
    return completion(reply(body));
  };
  return {
    calls,
    ports: createCapturePorts({
      fs: createNodeRepositoryFs(),
      writer: createNodeExclusiveFileWriter(),
      env: REVIEWER_ENV,
      homeDir: sandbox.makeTempDir('rdd-home-'),
      worktree,
      clock,
      fetch: fetchStub,
    }),
  };
};

const lensResult = (lens: string, subjectHash: string): string =>
  JSON.stringify({
    [INSPECTION_KEY]: { status: 'completed', paths: ['src/a.ts'] },
    [FINDINGS_KEY]: [],
    evidence: ['inspection: src/a.ts:1 reviewed against the frozen patch'],
    lens,
    [SUBJECT_HASH_KEY]: subjectHash,
  });

const REVIEW_LENSES = ['risk', 'resilience', 'readability', 'reliability'] as const;

interface OpenSlot {
  readonly lens: (typeof REVIEW_LENSES)[number];
  readonly order: number;
  readonly phaseRevision: string;
  readonly subjectHash: string;
}

const argumentOf = (input: object, name: string): string => {
  const args = Reflect.get(input, 'arguments');
  const found = Array.isArray(args) ? args.find((entry) => Reflect.get(entry, 'name') === name) : undefined;
  const value = found === undefined ? undefined : Reflect.get(found, 'value');
  if (typeof value !== 'string') {
    throw new TypeError(`missing collect argument ${name}`);
  }
  return value;
};

const openSlotOf = (collected: object): OpenSlot => {
  const inputs = Reflect.get(collected, 'inputs');
  const input = Array.isArray(inputs) ? inputs[0] : undefined;
  const lens = REVIEW_LENSES.find((candidate) => candidate === Reflect.get(input, 'lens'));
  const order = Reflect.get(input, 'order');
  if (lens === undefined || typeof order !== 'number') {
    throw new TypeError('the collect answer carries no lens slot');
  }
  return {
    lens,
    order,
    phaseRevision: argumentOf(input, 'expected-revision'),
    subjectHash: argumentOf(input, 'subject-hash'),
  };
};

const startedReview = async () => {
  const worktree = newRepository();
  write(worktree, 'src/a.ts', 'export const a = 2;\n');
  const started = await start(worktree, { consent: 'granted' });
  const lineage = argumentValue(started, 'lineage');
  const collected = await bound(worktree, { lineage });
  return { worktree, lineage, collected };
};

describe('lens capture over a real repository', () => {
  it('offers the open slot, captures a clean result through the backend and closes to approved', async () => {
    const { worktree, lineage, collected } = await startedReview();
    expect(collected).toMatchObject({ action: 'collect', [REASON_CODE_KEY]: 'reviewer_results_required' });
    const slot = openSlotOf(collected);
    const { ports, calls } = portsWith(worktree, () => lensResult(slot.lens, slot.subjectHash));

    const outcome = await captureLens(await ports, { lineage, ...slot });

    expect(outcome, JSON.stringify(outcome)).toMatchObject({ kind: 'captured', record: { status: 'approved' } });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe('https://api.example.com/v1/chat/completions');
    expect(calls[0]?.body).not.toContain('sk-test-key');
    await expect(bound(worktree, { lineage })).resolves.toMatchObject({
      action: 'execute',
      [REASON_CODE_KEY]: 'approved_acknowledgement_required',
    });
  });

  it('leaves the slot open and the record untouched when the model output fails admission', async () => {
    const { worktree, lineage, collected } = await startedReview();
    const slot = openSlotOf(collected);
    const { ports } = portsWith(worktree, () => 'not json at all');

    const outcome = await captureLens(await ports, { lineage, ...slot });

    expect(outcome).toMatchObject({ kind: 'rejected' });
    await expect(bound(worktree, { lineage })).resolves.toMatchObject({
      action: 'collect',
      [REASON_CODE_KEY]: 'reviewer_results_required',
    });
  });

  it('refuses a stale binding without calling the backend', async () => {
    const { worktree, lineage, collected } = await startedReview();
    const slot = openSlotOf(collected);
    const { ports, calls } = portsWith(worktree, () => 'unused');

    await expect(
      captureLens(await ports, { lineage, ...slot, phaseRevision: `sha256:${'0'.repeat(64)}` }),
    ).resolves.toEqual({ kind: 'refused', reason: 'capture_binding_mismatch' });
    expect(calls).toHaveLength(0);
  });
});
