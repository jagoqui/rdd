import { readResource } from '#mcp-server/application/read-resource/read-resource.use-case.ts';
import { buildPublishedContract } from '#mcp-server/domain/published-contract/build-published-contract/build-published-contract.ts';
import { schemaResourceUri } from '#mcp-server/domain/resource-uri/resource-uri.ts';

const contract = buildPublishedContract({ orchestrator: '# O\n', verificationGate: '# G\n' });
const SCHEMA = 'rdd.review-status/v1';

const portsWith = (run = vi.fn().mockResolvedValue({ isError: false, body: { title: 'status' } })) => ({
  run,
  schemaNames: [SCHEMA, 'https://rdd.local/schema/review/reviewer/v1'],
  contract,
});

describe('readResource', () => {
  it('reads the orchestrator contract with the digest on its first line', async () => {
    const outcome = await readResource(portsWith(), 'rdd://contract/orchestrator');

    expect(outcome).toEqual({
      kind: 'found',
      uri: 'rdd://contract/orchestrator',
      mimeType: 'text/markdown',
      text: contract.orchestrator,
    });
    expect(contract.orchestrator.split('\n')[0]).toBe(`rdd-assets-digest: ${contract.digest}`);
  });

  it('reads the verification gate', async () => {
    expect(await readResource(portsWith(), 'rdd://contract/verification-gate')).toEqual({
      kind: 'found',
      uri: 'rdd://contract/verification-gate',
      mimeType: 'text/markdown',
      text: contract.verificationGate,
    });
  });

  it('reads the assets digest', async () => {
    expect(await readResource(portsWith(), 'rdd://assets/digest')).toEqual({
      kind: 'found',
      uri: 'rdd://assets/digest',
      mimeType: 'text/plain',
      text: contract.digest,
    });
  });

  it('reads a schema body through the schema verb', async () => {
    const run = vi.fn().mockResolvedValue({ isError: false, body: { title: 'status' } });
    const uri = schemaResourceUri(SCHEMA);

    const outcome = await readResource(portsWith(run), uri);

    expect(run).toHaveBeenCalledWith(['schema', `--name=${SCHEMA}`]);
    expect(outcome).toEqual({
      kind: 'found',
      uri,
      mimeType: 'application/json',
      text: JSON.stringify({ title: 'status' }, null, 2),
    });
  });

  it('does not run the verb for a name that is not published', async () => {
    const run = vi.fn();

    expect(await readResource(portsWith(run), schemaResourceUri('--cwd=/etc'))).toEqual({ kind: 'unknown' });
    expect(run).not.toHaveBeenCalled();
  });

  it('reports an unknown resource when the verb refuses the name', async () => {
    const run = vi.fn().mockResolvedValue({ isError: true, body: { code: 'request_invalid' } });

    expect(await readResource(portsWith(run), schemaResourceUri(SCHEMA))).toEqual({ kind: 'unknown' });
  });

  it.each(['rdd://contract/other', 'rdd://schemas/', 'https://example.com/x'])('reports %s as unknown', async (uri) => {
    expect(await readResource(portsWith(), uri)).toEqual({ kind: 'unknown' });
  });
});
