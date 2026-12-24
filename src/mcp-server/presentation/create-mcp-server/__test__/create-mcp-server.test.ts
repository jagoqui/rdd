import { Client, InMemoryTransport } from '@modelcontextprotocol/client';

import { buildPublishedContract } from '#mcp-server/domain/published-contract/build-published-contract/build-published-contract.ts';
import { schemaResourceUri } from '#mcp-server/domain/resource-uri/resource-uri.ts';
import { createMcpServer } from '#mcp-server/presentation/create-mcp-server/create-mcp-server.ts';

const contract = buildPublishedContract({ orchestrator: '# O\n', verificationGate: '# G\n' });
const SCHEMA = 'rdd.review-status/v1';

const connect = async (run = vi.fn().mockResolvedValue({ isError: false, body: { ok: true } })) => {
  const server = createMcpServer({ name: 'rdd-mcp', version: '1.2.3', run, schemaNames: [SCHEMA], contract });
  const client = new Client({ name: 'test', version: '0.0.0' });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  return { client, run };
};

describe('createMcpServer', () => {
  it('introduces itself and sends the instructions', async () => {
    const { client } = await connect();

    expect(client.getServerVersion()).toMatchObject({ name: 'rdd-mcp', version: '1.2.3' });
    expect(client.getInstructions()).toContain('review_assess');
  });

  it('lists exactly the five tools and none takes a cwd', async () => {
    const { client } = await connect();

    const { tools } = await client.listTools();

    expect(tools.map(({ name }) => name).sort()).toEqual([
      'review',
      'review_assess',
      'review_capabilities',
      'review_mode_status',
      'review_status',
    ]);
    expect(JSON.stringify(tools)).not.toContain('cwd');
  });

  it('marks the typed tools read-only and the lifecycle tool as not', async () => {
    const { client } = await connect();

    const { tools } = await client.listTools();
    const hints = Object.fromEntries(tools.map(({ name, annotations }) => [name, annotations?.readOnlyHint]));

    expect(hints).toEqual({
      review: false,
      review_mode_status: true,
      review_capabilities: true,
      review_assess: true,
      review_status: true,
    });
  });

  it.each([
    ['review', { command: ['schema', '--name=x'] }, ['schema', '--name=x']],
    ['review_mode_status', {}, ['mode', 'status']],
    [
      'review_capabilities',
      { contract: 'rdd.review-integration/v2' },
      ['capabilities', '--contract=rdd.review-integration/v2'],
    ],
    ['review_assess', { base_ref: 'main', committed_only: true }, ['assess', '--base-ref=main', '--committed-only']],
    ['review_status', { lineage: 'review-a' }, ['status', '--lineage=review-a']],
  ])('maps the %s tool to its command', async (name, args, command) => {
    const { client, run } = await connect();

    const result = await client.callTool({ name, arguments: args });

    expect(run).toHaveBeenCalledWith(command);
    expect(result).toMatchObject({ isError: false, structuredContent: { ok: true } });
    expect(result.content).toEqual([{ type: 'text', text: '{"ok":true}' }]);
  });

  it('returns the failure of a command as an error result', async () => {
    const { client } = await connect(vi.fn().mockResolvedValue({ isError: true, body: { code: 'flag_forbidden' } }));

    const result = await client.callTool({ name: 'review', arguments: { command: ['status', '--cwd=/x'] } });

    expect(result).toMatchObject({ isError: true, structuredContent: { code: 'flag_forbidden' } });
  });

  it.each(['review', 'review_mode_status', 'review_capabilities', 'review_assess', 'review_status'])(
    'refuses a cwd argument on %s without running anything',
    async (name) => {
      const { client, run } = await connect();

      const result = await client.callTool({ name, arguments: { command: [], cwd: '/etc' } });

      expect(result.isError).toBe(true);
      expect(run).not.toHaveBeenCalled();
    },
  );
});

describe('createMcpServer resources and prompt', () => {
  it('lists the contract, the gate, the digest and the schema template', async () => {
    const { client } = await connect();

    const { resources } = await client.listResources();
    const { resourceTemplates } = await client.listResourceTemplates();

    expect(resources.map(({ uri }) => uri).sort()).toEqual([
      'rdd://assets/digest',
      'rdd://contract/orchestrator',
      'rdd://contract/verification-gate',
      schemaResourceUri(SCHEMA),
    ]);
    expect(resourceTemplates.map(({ uriTemplate }) => uriTemplate)).toEqual(['rdd://schemas/{name}']);
  });

  it('reads the contract with the digest on its first line, and the digest alone', async () => {
    const { client } = await connect();

    const orchestrator = await client.readResource({ uri: 'rdd://contract/orchestrator' });
    const digest = await client.readResource({ uri: 'rdd://assets/digest' });

    expect(orchestrator.contents).toEqual([
      { uri: 'rdd://contract/orchestrator', mimeType: 'text/markdown', text: contract.orchestrator },
    ]);
    expect(digest.contents[0]).toMatchObject({ text: contract.digest });
  });

  it('reads a schema through the schema verb', async () => {
    const { client, run } = await connect(vi.fn().mockResolvedValue({ isError: false, body: { title: 't' } }));

    const result = await client.readResource({ uri: schemaResourceUri(SCHEMA) });

    expect(run).toHaveBeenCalledWith(['schema', `--name=${SCHEMA}`]);
    expect(result.contents[0]).toMatchObject({
      mimeType: 'application/json',
      text: JSON.stringify({ title: 't' }, null, 2),
    });
  });

  it('refuses a resource that is not published', async () => {
    const { client } = await connect();

    await expect(client.readResource({ uri: schemaResourceUri('other/v1') })).rejects.toThrow('Resource not found');
  });

  it('serves the orchestrator prompt with the same text as the contract resource', async () => {
    const { client } = await connect();

    const { prompts } = await client.listPrompts();
    const prompt = await client.getPrompt({ name: 'rdd-orchestrator' });

    expect(prompts.map(({ name }) => name)).toEqual(['rdd-orchestrator']);
    expect(prompt.messages).toEqual([{ role: 'user', content: { type: 'text', text: contract.orchestrator } }]);
  });
});
