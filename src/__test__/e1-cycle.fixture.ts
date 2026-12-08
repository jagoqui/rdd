import type { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { blockerResult, refuterResult, validatorResult } from '#__test__/compose-capture.replies.ts';
import { newRepository, write } from '#__test__/compose-review.harness.ts';
import {
  argumentOfTransition,
  bodyOf,
  fieldOf,
  review,
  textValue,
  tokensOfTransition,
} from '#__test__/e1-server.fixture.ts';
import type { RecordedReply } from '#__test__/e1-server.model.ts';
import {
  FINDINGS_KEY,
  INSPECTION_KEY,
  SUBJECT_HASH_KEY,
} from '#review-capture/domain/lens-result/lens-result.constants.ts';

export const ESCALATION = ['--escalate-item=security', '--escalate-reason=touches the guard'] as const;

export const cleanLensResult = (lens: string, subjectHash: string): string =>
  JSON.stringify({
    [INSPECTION_KEY]: { status: 'completed', paths: ['src/a.ts'] },
    [FINDINGS_KEY]: [],
    evidence: ['inspection: src/a.ts:1 reviewed against the frozen patch'],
    lens,
    [SUBJECT_HASH_KEY]: subjectHash,
  });

export const changedRepository = (): string => {
  const worktree = newRepository();
  write(worktree, 'src/a.ts', 'export const a = 2;\n');
  return worktree;
};

export const tokensOfFirstInput = (status: object): ReadonlyArray<string> => {
  const inputs = fieldOf(status, 'inputs');
  const first = Array.isArray(inputs) ? inputs[0] : undefined;
  const args = fieldOf(first, 'arguments');
  return Array.isArray(args) ? args.map((entry) => textValue(entry, 'token')) : [];
};

export const boundStatus = async (client: Client, lineage: string) =>
  bodyOf(await review(client, ['status', `--lineage=${lineage}`, '--next-transition']));

export const startGranted = async (client: Client) => {
  const preflight = bodyOf(await review(client, ['status', ...ESCALATION]));
  const tokens = tokensOfTransition(fieldOf(preflight, 'next_transition'));
  return bodyOf(await review(client, ['start', ...tokens, '--consent=granted']));
};

export const approvedAcknowledgement = (status: object) => {
  const transition = fieldOf(status, 'next_transition');
  return {
    tokens: tokensOfTransition(transition),
    token: argumentOfTransition(transition, 'token'),
  };
};

const flagValue = (tokens: ReadonlyArray<string>, name: string): string =>
  tokens.find((token) => token.startsWith(`--${name}=`))?.slice(name.length + 3) ?? '';

export const nextReply = (
  verb: string,
  tokens: ReadonlyArray<string>,
  withBlocker: boolean,
): RecordedReply | undefined => {
  if (verb === 'capture-refuter') {
    return refuterResult;
  }
  if (verb === 'capture-validation') {
    return (prompt) => validatorResult(prompt, 'passed');
  }
  if (verb !== 'capture-result') {
    return undefined;
  }
  const lens = flagValue(tokens, 'lens');
  const subject = flagValue(tokens, 'subject-hash');
  return () => (withBlocker && lens === 'risk' ? blockerResult(lens, subject) : cleanLensResult(lens, subject));
};

export const verbOfFirstInput = (status: object): string => {
  const inputs = fieldOf(status, 'inputs');
  return textValue(Array.isArray(inputs) ? inputs[0] : undefined, 'operation').replace(/^review\./u, '');
};

const MAX_STEPS = 12;

export const driveToApproval = async (
  client: Client,
  worktree: string,
  lineage: string,
  replies: Array<RecordedReply>,
  withBlocker: boolean,
) => {
  const reasons: Array<string> = [];
  for (let step = 0; step < MAX_STEPS; step += 1) {
    const status = await boundStatus(client, lineage);
    reasons.push(textValue(status, 'reason_code'));
    if (textValue(status, 'action') !== 'collect') {
      return { reasons, final: status };
    }
    const verb = verbOfFirstInput(status);
    const tokens = tokensOfFirstInput(status);
    const reply = nextReply(verb, tokens, withBlocker);
    if (reply !== undefined) {
      replies.push(reply);
    }
    if (verb === 'capture-validation') {
      write(worktree, 'src/a.ts', 'export const a = 3;\n');
    }
    const extra = verb === 'capture-correction-plan' ? ['--correction-lines=2'] : [];
    await review(client, [verb, ...tokens, ...extra]);
  }
  throw new Error('the review did not reach a final status');
};
