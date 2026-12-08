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
import { createCaptureVerbHandlers } from '#compose-verb-handlers-capture.ts';
import {
  FINDINGS_KEY,
  INSPECTION_KEY,
  SUBJECT_HASH_KEY,
} from '#review-capture/domain/lens-result/lens-result.constants.ts';
import { createNodeExclusiveFileWriter } from '#shared/infrastructure/node-exclusive-file-writer/node-exclusive-file-writer.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';

export { sandbox };

type Reply = (prompt: string) => string;

const clock = { now: () => new Date('2026-12-06T10:00:00.000Z') };

export const optionsFor = (worktree: string, fetchStub: typeof fetch) => ({
  fs: createNodeRepositoryFs(),
  writer: createNodeExclusiveFileWriter(),
  env: REVIEWER_ENV,
  homeDir: sandbox.makeTempDir('rdd-home-'),
  worktree,
  clock,
  fetch: fetchStub,
});

export const handlersWith = (worktree: string, replies: Array<Reply>) => {
  const calls: Array<string> = [];
  const fetchStub: typeof fetch = async (_input, init) => {
    const prompt = promptOf(String(init?.body ?? ''));
    calls.push(prompt);
    const reply = replies.shift();
    const content = reply === undefined ? 'no reply scripted' : reply(prompt);
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 });
  };
  return { calls, handlers: createCaptureVerbHandlers(optionsFor(worktree, fetchStub)) };
};

export const lensReply = (lens: string, subjectHash: string): string =>
  JSON.stringify({
    [INSPECTION_KEY]: { status: 'completed', paths: ['src/a.ts'] },
    [FINDINGS_KEY]: [],
    evidence: ['inspection: src/a.ts:1 reviewed against the frozen patch'],
    lens,
    [SUBJECT_HASH_KEY]: subjectHash,
  });

export const inputFlags = (collected: object): Readonly<Record<string, string>> => {
  const inputs = Reflect.get(collected, 'inputs');
  const args: unknown = Array.isArray(inputs) ? Reflect.get(inputs[0], 'arguments') : [];
  const entries = Array.isArray(args) ? args.map((entry) => [String(entry.name), String(entry.value)]) : [];
  return Object.fromEntries(entries);
};

export const startedReview = async () => {
  const worktree = newRepository();
  write(worktree, 'src/a.ts', 'export const a = 2;\n');
  const lineage = argumentValue(await start(worktree, { consent: 'granted' }), 'lineage');
  const flags = inputFlags(await bound(worktree, { lineage }));
  return { worktree, lineage, flags };
};

const collected = (worktree: string, lineage: string) => bound(worktree, { lineage });

export const reachCorrectionPlan = async (replies: Array<Reply>) => {
  const { worktree, lineage, flags } = await startedReview();
  const { lens, 'subject-hash': subjectHash } = flags;
  const { handlers, calls } = handlersWith(worktree, [
    () => blockerResult(String(lens), String(subjectHash)),
    refuterResult,
    ...replies,
  ]);
  await handlers['capture-result']({ flags });
  await handlers['capture-refuter']({ flags: inputFlags(await collected(worktree, lineage)) });
  return { worktree, lineage, handlers, calls, planFlags: inputFlags(await collected(worktree, lineage)) };
};

export const reachValidation = async (verdict: 'passed' | 'failed' | 'garbled') => {
  const reached = await reachCorrectionPlan([
    (prompt) => (verdict === 'garbled' ? 'not json' : validatorResult(prompt, verdict)),
  ]);
  await reached.handlers['capture-correction-plan']({ flags: { ...reached.planFlags, 'correction-lines': '2' } });
  write(reached.worktree, 'src/a.ts', 'export const a = 3;\n');
  return { ...reached, validationFlags: inputFlags(await collected(reached.worktree, reached.lineage)) };
};
