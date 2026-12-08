import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readRecord, sandbox, transactionsDir } from '#__test__/compose-review.harness.ts';
import { ACTOR, abandonBinding, abandonCommand } from '#__test__/e1-binding.fixture.ts';
import {
  boundStatus,
  changedRepository,
  cleanLensResult,
  startGranted,
  tokensOfFirstInput,
} from '#__test__/e1-cycle.fixture.ts';
import { bodyOf, connectE1, review, textValue, wire } from '#__test__/e1-server.fixture.ts';
import type { RecordedReply } from '#__test__/e1-server.model.ts';

afterAll(() => sandbox.cleanup());

const reviewing = async () => {
  const worktree = changedRepository();
  const replies: Array<RecordedReply> = [];
  const { client } = await connectE1(worktree, replies);
  const started = await startGranted(client);
  return {
    worktree,
    client,
    replies,
    lineage: textValue(started, 'lineage_id'),
    revision: textValue(started, 'revision'),
  };
};

const invalidateCommand = (lineage: string, revision: string) => [
  'invalidate',
  `--lineage=${lineage}`,
  `--expected-revision=${revision}`,
  '--reason=wrong target',
];

describe('E1 validate over the MCP review tool', () => {
  it('reports the gate informationally and changes no state', async () => {
    const worktree = changedRepository();
    const { client } = await connectE1(worktree);

    const result = await review(client, ['validate', '--gate=pre-commit', '--json']);

    expect(result).toMatchObject(
      wire({
        isError: false,
        structuredContent: { schema: 'rdd.review-gate-result/v1', context: { gate: 'pre-commit' } },
      }),
    );
    expect(existsSync(transactionsDir(worktree))).toBe(false);
    expect(await review(client, ['validate', '--gate=nightly'])).toMatchObject(
      wire({
        isError: true,
        structuredContent: { operation: 'review.validate', code: 'gate_invalid' },
      }),
    );
  });
});

describe('E1 invalidate over the MCP review tool', () => {
  it('invalidates a pristine reviewing lineage and reports the stale revision on a replay', async () => {
    const { worktree, client, lineage, revision } = await reviewing();

    const invalidated = await review(client, invalidateCommand(lineage, revision));
    const replay = await review(client, invalidateCommand(lineage, revision));

    expect(invalidated).toMatchObject(
      wire({
        isError: false,
        structuredContent: { schema: 'rdd.review-invalidated/v1', lineageId: lineage, state: 'invalidated' },
      }),
    );
    expect(readRecord(worktree, lineage)).toMatchObject(wire({ state: { status: 'invalidated' } }));
    expect(replay).toMatchObject(wire({ isError: true, structuredContent: { code: 'revision_stale' } }));
  });

  it('refuses a reviewing lineage that already holds a captured lens result', async () => {
    const { worktree, client, replies, lineage } = await reviewing();
    const status = await boundStatus(client, lineage);
    const tokens = tokensOfFirstInput(status);
    const lens = tokens.find((token) => token.startsWith('--lens='))?.slice('--lens='.length) ?? '';
    const subject = tokens.find((token) => token.startsWith('--subject-hash='))?.slice('--subject-hash='.length) ?? '';
    replies.push(() => cleanLensResult(lens, subject));
    const captured = await review(client, ['capture-result', ...tokens]);
    const before = readRecord(worktree, lineage);
    const revision = textValue(bodyOf(captured), 'store_revision');

    const refused = await review(client, invalidateCommand(lineage, revision));

    expect(bodyOf(captured)).toMatchObject(wire({ outcome: 'captured', state: 'reviewing' }));
    expect(refused).toMatchObject(
      wire({
        isError: true,
        structuredContent: { operation: 'review.invalidate', code: 'not_pristine' },
      }),
    );
    expect(readRecord(worktree, lineage)).toEqual(before);
  });
});

describe('E1 abandon over the MCP review tool', () => {
  it('refuses a binding that differs by one byte, then abandons with the exact 8-line binding', async () => {
    const { worktree, client, lineage, revision } = await reviewing();
    const binding = abandonBinding(worktree, lineage, revision);
    const before = readRecord(worktree, lineage);

    const refused = await review(client, abandonCommand(lineage, revision, `${binding}\n`));
    const abandoned = await review(client, abandonCommand(lineage, revision, binding));

    expect(binding.split('\n')).toHaveLength(8);
    expect(refused).toMatchObject(wire({ isError: true, structuredContent: { code: 'authorization_mismatch' } }));
    expect(JSON.stringify(refused)).not.toContain('snapshot_identity');
    expect(before).toMatchObject(wire({ state: { status: 'reviewing' } }));
    expect(abandoned).toMatchObject(
      wire({
        isError: false,
        structuredContent: { schema: 'rdd.review-abandoned/v1', lineageId: lineage, authority: 'discarded' },
      }),
    );
    expect(existsSync(join(transactionsDir(worktree), 'v2', lineage))).toBe(false);
    expect(
      JSON.parse(readFileSync(join(transactionsDir(worktree), 'abandoned', 'v1', `${lineage}.json`), 'utf8')),
    ).toMatchObject(
      wire({
        schema: 'rdd.review-abandoned-record/v1',
        lineage,
        actor: ACTOR,
        status: 'reviewing',
      }),
    );
  });

  it('prints no template when called without flags and lets START open a fresh lineage afterwards', async () => {
    const { worktree, client, lineage, revision } = await reviewing();

    const bare = await review(client, ['abandon']);
    await review(client, abandonCommand(lineage, revision, abandonBinding(worktree, lineage, revision)));

    expect(bare).toMatchObject(wire({ isError: true, structuredContent: { code: 'request_invalid' } }));
    expect(JSON.stringify(bare)).not.toContain('rdd.review-abandon-authorization');
    expect(await startGranted(client)).toMatchObject(wire({ action: 'created', state: 'reviewing' }));
  });
});
