import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { readRecord, sandbox, transactionsDir } from '#__test__/compose-review.harness.ts';
import {
  approvedAcknowledgement,
  changedRepository,
  driveToApproval,
  ESCALATION,
  startGranted,
} from '#__test__/e1-cycle.fixture.ts';
import {
  bodyOf,
  connectE1,
  fieldOf,
  review,
  textValue,
  tokensOfTransition,
  wire,
} from '#__test__/e1-server.fixture.ts';
import type { RecordedReply } from '#__test__/e1-server.model.ts';

afterAll(() => sandbox.cleanup());

const REVIEW_LENSES = ['review-risk', 'review-resilience', 'review-readability', 'review-reliability'];
const LENS_STEPS = Array.from({ length: 4 }, () => 'reviewer_results_required');
const CORRECTION_STEPS = ['provider_refuter_required', 'correction_plan_required', 'targeted_validation_required'];

const reviewedAndAcknowledged = async (withBlocker: boolean) => {
  const worktree = changedRepository();
  const replies: Array<RecordedReply> = [];
  const { client, prompts } = await connectE1(worktree, replies);
  const lineage = textValue(await startGranted(client), 'lineage_id');
  const { reasons, final } = await driveToApproval(client, worktree, lineage, replies, withBlocker);
  const acknowledged = await review(client, ['acknowledge-approved', ...approvedAcknowledgement(final).tokens]);
  return { worktree, client, prompts, lineage, reasons, final, acknowledged: bodyOf(acknowledged) };
};

describe('E1 full review cycle over the MCP review tool', () => {
  it('assesses a due review, asks for consent without persisting, then starts with relay consent', async () => {
    const worktree = changedRepository();
    const { client } = await connectE1(worktree);

    const assessed = bodyOf(
      await client.callTool({
        name: 'review_assess',
        arguments: wire({ escalateItem: 2, escalateReason: 'touches the guard' }),
      }),
    );
    const preflight = bodyOf(await review(client, ['status', ...ESCALATION]));
    const prompt = bodyOf(
      await review(client, ['start', ...tokensOfTransition(fieldOf(preflight, 'next_transition'))]),
    );
    const noRecordYet = existsSync(join(transactionsDir(worktree), 'v2'));
    const started = await startGranted(client);

    expect(assessed).toMatchObject(wire({ risk: 'high', reviewDue: true, reviewDueReason: 'high_risk' }));
    expect(prompt).toMatchObject(wire({ action: 'consent_required', blocking: true }));
    expect(noRecordYet).toBe(false);
    expect(started).toMatchObject(
      wire({
        action: 'created',
        state: 'reviewing',
        riskLevel: 'high',
        consentChannel: 'relay',
        selectedLenses: REVIEW_LENSES,
        correctionBudget: 2,
      }),
    );
    expect(readRecord(worktree, textValue(started, 'lineage_id'))).toMatchObject(
      wire({ state: { status: 'reviewing' } }),
    );
  });
});

describe('E1 corrected review cycle over the MCP review tool', () => {
  it('runs four lenses, a correction and the validator to approved, then burns the authority', async () => {
    const { worktree, prompts, lineage, reasons, final, acknowledged, client } = await reviewedAndAcknowledged(true);

    expect(reasons).toEqual([...LENS_STEPS, ...CORRECTION_STEPS, 'approved_acknowledgement_required']);
    expect(final).toMatchObject(wire({ action: 'execute', lineageId: lineage }));
    expect(prompts).toHaveLength(6);
    expect(JSON.stringify(prompts)).not.toContain('sk-test-key');
    expect(acknowledged).toMatchObject(
      wire({
        schema: 'rdd.review-acknowledged/v1',
        lineageId: lineage,
        authority: 'burned',
      }),
    );
    expect(existsSync(join(transactionsDir(worktree), 'v2', lineage))).toBe(false);
    expect(existsSync(join(transactionsDir(worktree), 'terminal-consumption', 'v1'))).toBe(true);
    expect(bodyOf(await review(client, ['status', `--lineage=${lineage}`]))).toMatchObject(
      wire({
        reasonCode: 'lineage_unknown',
      }),
    );
  });

  it('reports target_already_acknowledged for the burned target after four clean lenses', async () => {
    const { client, reasons, acknowledged, lineage } = await reviewedAndAcknowledged(false);

    expect(reasons).toEqual([...LENS_STEPS, 'approved_acknowledgement_required']);
    expect(acknowledged).toMatchObject(wire({ lineageId: lineage, authority: 'burned' }));
    expect(bodyOf(await review(client, ['status']))).toMatchObject(
      wire({
        action: 'stop',
        reasonCode: 'target_already_acknowledged',
      }),
    );
    expect(bodyOf(await review(client, ['start', '--consent=granted']))).toMatchObject(
      wire({
        action: 'stop',
        reasonCode: 'target_already_acknowledged',
      }),
    );
  });

  it.fails('E1-D1: keeps the corrected candidate consumed after the burn of a corrected review', async () => {
    const { client } = await reviewedAndAcknowledged(true);

    expect(bodyOf(await review(client, ['status']))).toMatchObject(
      wire({
        action: 'stop',
        reasonCode: 'target_already_acknowledged',
      }),
    );
  });
});
