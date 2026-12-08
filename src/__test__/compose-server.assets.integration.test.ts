import { newRepository } from '#__test__/compose-review.harness.ts';
import { callReview, connect, textOf } from '#__test__/compose-server.fixture.ts';
import { PUBLISHED_SCHEMAS } from '#compose-verb-handlers-core-schemas.constants.ts';
import { schemaResourceUri } from '#mcp-server/domain/resource-uri/resource-uri.ts';

const SCHEMA = 'rdd.review-status/v1';
const STALE_DIGEST = `sha256:${'f'.repeat(64)}`;

describe('the published assets over an in-memory transport', () => {
  it('publishes the contract, the gate and the digest, with the digest on the first line', async () => {
    const client = await connect(newRepository());

    const digest = textOf((await client.readResource({ uri: 'rdd://assets/digest' })).contents);
    const orchestrator = textOf((await client.readResource({ uri: 'rdd://contract/orchestrator' })).contents);
    const gate = textOf((await client.readResource({ uri: 'rdd://contract/verification-gate' })).contents);

    expect(digest).toMatch(/^sha256:[0-9a-f]{64}$/u);
    expect(orchestrator.split('\n')[0]).toBe(`rdd-assets-digest: ${digest}`);
    expect(gate.split('\n')[0]).toBe(`rdd-assets-digest: ${digest}`);
    expect(orchestrator).toContain('Review Orchestration Contract');
    expect(gate).toContain('## ODD-only variant');
  });

  it('publishes every schema of the schema verb as a resource with the same body', async () => {
    const client = await connect(newRepository());

    const { resources } = await client.listResources();
    const schemaUris = resources.map(({ uri }) => uri).filter((uri) => uri.startsWith('rdd://schemas/'));
    const body = await client.readResource({ uri: schemaResourceUri(SCHEMA) });

    expect(schemaUris).toHaveLength(PUBLISHED_SCHEMAS.size);
    expect(JSON.parse(textOf(body.contents))).toEqual(PUBLISHED_SCHEMAS.get(SCHEMA));
  });

  it('serves the same text as a prompt', async () => {
    const client = await connect(newRepository());

    const resource = textOf((await client.readResource({ uri: 'rdd://contract/orchestrator' })).contents);
    const prompt = await client.getPrompt({ name: 'rdd-orchestrator' });

    expect(prompt.messages).toEqual([{ role: 'user', content: { type: 'text', text: resource } }]);
  });

  it('stops status and start on a stale digest and lets the published one through', async () => {
    const client = await connect(newRepository());
    const digest = textOf((await client.readResource({ uri: 'rdd://assets/digest' })).contents);
    const contract = '--contract=rdd.review-integration/v2';

    const stale = await callReview(client, ['status', contract, `--contract-digest=${STALE_DIGEST}`]);
    const staleStart = await callReview(client, ['start', contract, `--contract-digest=${STALE_DIGEST}`]);
    const current = await callReview(client, ['status', contract, `--contract-digest=${digest}`]);
    const absent = await callReview(client, ['status', contract]);

    expect(stale).toMatchObject({
      isError: true,
      structuredContent: {
        code: 'managed_assets_outdated',
        continuation: { operation: 'read_resource', uri: 'rdd://contract/orchestrator' },
      },
    });
    expect(staleStart).toMatchObject({ isError: true, structuredContent: { code: 'managed_assets_outdated' } });
    expect(current.structuredContent).not.toMatchObject({ code: 'managed_assets_outdated' });
    expect(absent.structuredContent).toEqual(current.structuredContent);
  });
});

describe('the published contract text for abandon and collect', () => {
  it('says the maintainer supplies the abandon binding and documents the root inputs[]', async () => {
    const client = await connect(newRepository());

    const orchestrator = textOf((await client.readResource({ uri: 'rdd://contract/orchestrator' })).contents);

    expect(orchestrator).not.toContain('run it with no flags for the binding template');
    expect(orchestrator).not.toContain("carried by the stop's `continuation`");
    expect(orchestrator).toContain('no stop or refusal emits the binding');
    expect(orchestrator).toContain('`inputs[]`');
  });
});
