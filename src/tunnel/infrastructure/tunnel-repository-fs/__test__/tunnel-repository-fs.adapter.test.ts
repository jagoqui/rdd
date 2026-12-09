import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createFakeWriteBackChannel } from '#tunnel/infrastructure/fake-write-back-channel/fake-write-back-channel.adapter.ts';
import { createTunnelRepositoryFs } from '#tunnel/infrastructure/tunnel-repository-fs/tunnel-repository-fs.adapter.ts';

const root = mkdtempSync(join(tmpdir(), 'rdd-tunnel-fs-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);
const decode = (data: Uint8Array | undefined): string | undefined =>
  data === undefined ? undefined : new TextDecoder().decode(data);
const codeOf = async (run: () => Promise<unknown>): Promise<unknown> => {
  try {
    await run();
  } catch (error) {
    return error instanceof Error && 'code' in error ? error.code : 'no-code';
  }
  return 'no-error';
};

// The same behavior is demanded from the Node adapter and from the tunnel adapter: a store built on the port must not
// be able to tell which one it runs on.
describe.each([
  ['node', () => createNodeRepositoryFs()],
  ['tunnel', () => createTunnelRepositoryFs(createFakeWriteBackChannel())],
])('RepositoryFs contract: %s', (_name, create) => {
  const fs = create();
  const base = join(root, `contract-${_name}`);

  it('writes atomically, creating the directories, and reads the bytes back', async () => {
    await fs.writeFileAtomic(join(base, 'a', 'b.json'), bytes('payload'));

    expect(decode(await fs.readFile(join(base, 'a', 'b.json')))).toBe('payload');
    expect(decode(await fs.readFileIfExists(join(base, 'a', 'b.json')))).toBe('payload');
  });

  it('reports a missing file as undefined from readFileIfExists and as ENOENT from readFile', async () => {
    await expect(fs.readFileIfExists(join(base, 'none'))).resolves.toBeUndefined();
    await expect(codeOf(() => fs.readFile(join(base, 'none')))).resolves.toBe('ENOENT');
  });

  it('answers lstat with the kind and undefined for a missing path', async () => {
    await expect(fs.lstat(join(base, 'a', 'b.json'))).resolves.toMatchObject({ kind: 'file', size: 7 });
    await expect(fs.lstat(join(base, 'a'))).resolves.toMatchObject({ kind: 'directory' });
    await expect(fs.lstat(join(base, 'none'))).resolves.toBeUndefined();
  });

  it('lists a directory and raises ENOENT for one that is not there', async () => {
    await fs.writeFileAtomic(join(base, 'a', 'c.json'), bytes('2'));

    expect((await fs.readdir(join(base, 'a'))).sort()).toEqual(['b.json', 'c.json']);
    await expect(codeOf(() => fs.readdir(join(base, 'none')))).resolves.toBe('ENOENT');
  });

  it('creates nested directories and is idempotent', async () => {
    await fs.mkdir(join(base, 'm', 'n'));
    await fs.mkdir(join(base, 'm', 'n'));

    await expect(fs.lstat(join(base, 'm', 'n'))).resolves.toMatchObject({ kind: 'directory' });
  });

  it('removes a tree and tolerates a missing one', async () => {
    await fs.removeTree(join(base, 'a'));
    await fs.removeTree(join(base, 'never'));

    await expect(fs.lstat(join(base, 'a'))).resolves.toBeUndefined();
    await expect(fs.readFileIfExists(join(base, 'a', 'b.json'))).resolves.toBeUndefined();
  });
});

describe('createTunnelRepositoryFs', () => {
  it('has no link to read in the state subtree, whatever the path', async () => {
    const fs = createTunnelRepositoryFs(createFakeWriteBackChannel());
    await fs.writeFileAtomic('/s/f', bytes('x'));

    await expect(codeOf(() => fs.readlink('/s/f'))).resolves.toBe('EINVAL');
    await expect(codeOf(() => fs.readlink('/s/none'))).resolves.toBe('EINVAL');
  });

  it('sends every operation through the channel, one round trip each', async () => {
    const channel = createFakeWriteBackChannel();
    const fs = createTunnelRepositoryFs(channel);

    await fs.writeFileAtomic('/s/f', bytes('x'));
    await fs.readFile('/s/f');
    await fs.lstat('/s/f');

    expect(channel.stats().byOperation).toEqual({ writeAtomic: 1, read: 1, stat: 1 });
  });

  it('lets a failing tunnel surface as an error instead of a missing file', async () => {
    const fs = createTunnelRepositoryFs(
      createFakeWriteBackChannel({
        fail: (operation) => (operation === 'read' ? new Error('tunnel down') : undefined),
      }),
    );

    await expect(fs.readFileIfExists('/s/f')).rejects.toThrow('tunnel down');
  });
});
