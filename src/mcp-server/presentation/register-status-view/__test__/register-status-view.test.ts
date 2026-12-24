import { Client, InMemoryTransport } from '@modelcontextprotocol/client';
import type { ClientCapabilities } from '@modelcontextprotocol/server';

import { buildPublishedContract } from '#mcp-server/domain/published-contract/build-published-contract/build-published-contract.ts';
import { STATUS_VIEW_URI } from '#mcp-server/domain/status-view/status-view.constants.ts';
import { toStatusView } from '#mcp-server/domain/status-view/to-status-view/to-status-view.ts';
import { createMcpServer } from '#mcp-server/presentation/create-mcp-server/create-mcp-server.ts';

const HTML = '<!doctype html><title>view</title>';
const MIME = 'text/html;profile=mcp-app';
const UI: ClientCapabilities = { extensions: { 'io.modelcontextprotocol/ui': { mimeTypes: [MIME] } } };
const contract = buildPublishedContract({ orchestrator: '# O\n', verificationGate: '# G\n' });
const COLLECT = {
  schema: 'rdd.review-status/v1',
  action: 'collect',
  reason_code: 'lens_result_required',
  lineage_id: 'review-a',
  revision: 'rev-a',
  target: { kind: 'current-changes', identity: 'x' },
  forecast: { horizon: 'partial', steps: [{ step: 1, kind: 'collect', reason_code: 'r', description: 'Collect.' }] },
  inputs: [{ role: 'lens', lens: 'risk', order: 1, operation: 'capture', command: 'review', arguments: [] }],
};

const connect = async (capabilities: ClientCapabilities, statusViewHtml: string | null = HTML) => {
  const run = vi.fn().mockResolvedValue({ isError: false, body: COLLECT });
  const server = createMcpServer({
    name: 'rdd-mcp',
    version: '1.2.3',
    run,
    schemaNames: [],
    contract,
    ...(statusViewHtml === null ? {} : { statusViewHtml }),
  });
  const client = new Client({ name: 'test', version: '0.0.0' }, { capabilities });
  const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverSide), client.connect(clientSide)]);
  return { client, run };
};

const metaOf = async (client: Client, name: string) =>
  (await client.listTools()).tools.find((tool) => tool.name === name)?._meta;

describe('the status view', () => {
  it('links the status tool to the view when the host shows MCP Apps', async () => {
    const { client } = await connect(UI);

    expect(await metaOf(client, 'review_status')).toMatchObject({ ui: { resourceUri: STATUS_VIEW_URI } });
    const view = await client.readResource({ uri: STATUS_VIEW_URI });
    expect(view.contents).toMatchObject([{ uri: STATUS_VIEW_URI, mimeType: MIME, text: HTML }]);
  });

  it('never links any other tool to the view', async () => {
    const { client } = await connect(UI);

    const { tools } = await client.listTools();

    expect(tools.filter(({ name }) => name !== 'review_status').map((tool) => tool._meta?.['ui'])).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
    ]);
  });

  it.each([
    ['no extensions', {}],
    ['another extension', { extensions: { 'io.example/other': {} } }],
    [
      'the extension without the MCP App mime type',
      { extensions: { 'io.modelcontextprotocol/ui': { mimeTypes: [] } } },
    ],
    ['the extension without any mime types', { extensions: { 'io.modelcontextprotocol/ui': {} } }],
  ])('offers no view when the host advertises %s', async (_label, capabilities) => {
    const { client } = await connect(capabilities);

    const { tools } = await client.listTools();
    const { resources } = await client.listResources();

    expect(JSON.stringify(tools)).not.toContain('resourceUri');
    expect(resources.map(({ uri }) => uri)).not.toContain(STATUS_VIEW_URI);
    await expect(client.readResource({ uri: STATUS_VIEW_URI })).rejects.toThrow();
  });

  it('offers no view when the server was composed without one', async () => {
    const { client } = await connect(UI, null);

    expect(JSON.stringify((await client.listTools()).tools)).not.toContain('resourceUri');
  });

  it('returns the same status text with or without the host support', async () => {
    const withUi = await connect(UI);
    const withoutUi = await connect({});

    const shown = await withUi.client.callTool({ name: 'review_status', arguments: {} });
    const plain = await withoutUi.client.callTool({ name: 'review_status', arguments: {} });

    expect(shown).toEqual(plain);
    expect(shown.content).toEqual([{ type: 'text', text: JSON.stringify(COLLECT) }]);
  });

  it('shows what status returns: the view model is the projection of that very result', async () => {
    const { client } = await connect(UI);

    const result = await client.callTool({ name: 'review_status', arguments: {} });

    expect(toStatusView(result.structuredContent)).toEqual({
      phase: 'collect',
      reason: 'lens_result_required',
      description: 'Collect.',
      horizon: 'partial',
      targetKind: 'current-changes',
      pending: [{ role: 'lens', lens: 'risk', order: 1 }],
    });
  });
});
