import { newRepository, sandbox, write } from '#__test__/compose-review.harness.ts';
import { callReview, connect } from '#__test__/compose-server.fixture.ts';
import { PUBLISHED_SCHEMAS } from '#compose-verb-handlers-core-schemas.constants.ts';

const SCHEMA = 'rdd.review-status/v1';

describe('the review tools over an in-memory transport', () => {
  it('introduces itself, sends the instructions and offers exactly the five tools', async () => {
    const client = await connect(newRepository());

    const { tools } = await client.listTools();

    expect(client.getServerVersion()).toMatchObject({ name: 'rdd-mcp', version: '1.2.3' });
    expect(client.getInstructions()).toContain('review_assess');
    expect(client.getServerCapabilities()).toMatchObject({ tools: {}, resources: {}, prompts: {} });
    expect(tools.map(({ name }) => name).sort()).toEqual([
      'review',
      'review_assess',
      'review_capabilities',
      'review_mode_status',
      'review_status',
    ]);
  });

  it('reads the mode through the typed tool', async () => {
    const client = await connect(newRepository());

    const result = await client.callTool({ name: 'review_mode_status', arguments: {} });

    expect(result).toMatchObject({ isError: false, structuredContent: { schema: 'rdd.rdd-mode-status/v1' } });
  });

  it('advertises the capabilities of this build', async () => {
    const client = await connect(newRepository());

    const result = await client.callTool({
      name: 'review_capabilities',
      arguments: { contract: 'rdd.review-integration/v2' },
    });

    expect(result).toMatchObject({
      isError: false,
      structuredContent: {
        schema: 'rdd.review-integration.capabilities/v2.6',
        package: { name: 'rdd-mcp', version: '1.2.3', release_channel: 'stable' },
        build: { id: expect.stringMatching(/^sha256:[0-9a-f]{64}$/u) },
      },
    });
  });

  it('assesses the pending change of the workspace', async () => {
    const worktree = newRepository();
    write(worktree, 'src/a.ts', 'export const a = 2;\n');
    const client = await connect(worktree);

    const result = await client.callTool({ name: 'review_assess', arguments: {} });

    expect(result).toMatchObject({ isError: false, structuredContent: { schema: 'rdd.review-assessment/v1' } });
  });

  it('serves the schema verb through the review tool', async () => {
    const client = await connect(newRepository());

    const result = await callReview(client, ['schema', `--name=${SCHEMA}`]);

    expect(result.isError).toBe(false);
    expect(result.structuredContent).toEqual(PUBLISHED_SCHEMAS.get(SCHEMA));
  });
});

describe('the review tool refusals over an in-memory transport', () => {
  it('rejects a cwd token with the typed failure envelope', async () => {
    const client = await connect(newRepository());

    const result = await callReview(client, ['status', '--cwd=/etc']);

    expect(result).toMatchObject({
      isError: true,
      structuredContent: {
        schema: 'rdd.review-integration.failure/v2',
        operation: 'review.command',
        code: 'flag_forbidden',
      },
    });
  });

  it('starts over a directory that is not a git repository and answers with the typed envelope', async () => {
    const client = await connect(sandbox.makeTempDir('rdd-not-git-'));

    const result = await client.callTool({ name: 'review_assess', arguments: {} });

    expect(result).toMatchObject({
      isError: true,
      structuredContent: { schema: 'rdd.review-integration.failure/v2', code: 'repository_layout_invalid' },
    });
    expect(JSON.stringify(result)).not.toContain('rdd-not-git-');
  });
});
