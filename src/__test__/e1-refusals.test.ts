import { existsSync } from 'node:fs';

import { sandbox, transactionsDir } from '#__test__/compose-review.harness.ts';
import { changedRepository } from '#__test__/e1-cycle.fixture.ts';
import { bodyOf, connectE1, review, textValue, wire } from '#__test__/e1-server.fixture.ts';

afterAll(() => sandbox.cleanup());

const CONTRACT = '--contract=rdd.review-integration/v2';
const STALE_DIGEST = `sha256:${'f'.repeat(64)}`;

describe('E1 cwd refusal over the MCP tools', () => {
  it.each([
    ['review', { command: ['status'], cwd: '/etc' }],
    ['review_assess', { cwd: '/etc' }],
    ['review_mode_status', { cwd: '/etc' }],
    ['review_capabilities', { cwd: '/etc' }],
  ])('rejects cwd as an argument of %s', async (name, args) => {
    const { client } = await connectE1(changedRepository());

    const result = await client.callTool({ name, arguments: args });

    expect(result).toMatchObject(
      wire({
        isError: true,
        content: [{ type: 'text', text: expect.stringContaining('Unrecognized key: "cwd"') }],
      }),
    );
  });

  it.each([
    ['status', ['status', '--cwd=/etc']],
    ['start', ['start', '--cwd=/etc', '--consent=granted']],
    ['mode', ['mode', 'disable', '--scope=clone', '--cwd=/etc']],
    ['a separate value token', ['status', '--cwd', '/etc']],
  ])('refuses --cwd as a flag of %s with the typed envelope and changes no state', async (_name, command) => {
    const worktree = changedRepository();
    const { client } = await connectE1(worktree);

    const refused = await review(client, command);

    expect(refused).toMatchObject(
      wire({
        isError: true,
        structuredContent: {
          schema: 'rdd.review-integration.failure/v2',
          operation: 'review.command',
          code: 'flag_forbidden',
          mutationOutcome: 'not_started',
        },
      }),
    );
    expect(existsSync(transactionsDir(worktree))).toBe(false);
    expect(await client.callTool({ name: 'review_mode_status', arguments: {} })).toMatchObject(
      wire({
        structuredContent: { effective: 'on' },
      }),
    );
  });

  it('refuses an unknown flag with flag_unknown and creates nothing', async () => {
    const worktree = changedRepository();
    const { client } = await connectE1(worktree);

    const refused = await review(client, ['start', '--bogus=1', '--consent=granted']);

    expect(refused).toMatchObject(wire({ isError: true, structuredContent: { code: 'flag_unknown' } }));
    expect(existsSync(transactionsDir(worktree))).toBe(false);
  });
});

describe('E1 managed assets over the MCP review tool', () => {
  it('stops START on a stale digest, persists nothing and recovers from the named resource', async () => {
    const worktree = changedRepository();
    const { client } = await connectE1(worktree);

    const stale = await review(client, ['start', CONTRACT, `--contract-digest=${STALE_DIGEST}`, '--consent=granted']);

    expect(stale).toMatchObject(
      wire({
        isError: true,
        structuredContent: {
          code: 'managed_assets_outdated',
          continuation: { operation: 'read_resource', uri: 'rdd://contract/orchestrator' },
        },
      }),
    );
    expect(existsSync(transactionsDir(worktree))).toBe(false);

    const resource = await client.readResource({ uri: 'rdd://contract/orchestrator' });
    const [first] = resource.contents;
    const firstLine = String(first !== undefined && 'text' in first ? first.text : '').split('\n')[0] ?? '';
    const digest = firstLine.replace('rdd-assets-digest: ', '');
    const current = bodyOf(await review(client, ['status', CONTRACT, `--contract-digest=${digest}`]));

    expect(digest).toMatch(/^sha256:[0-9a-f]{64}$/u);
    expect(textValue(current, 'schema')).toBe('rdd.review-status/v1');
    expect(current).not.toMatchObject(wire({ code: 'managed_assets_outdated' }));
  });
});
