import type { ChannelEntry, WriteBackChannel } from '#shared/application/ports/write-back-channel.port.ts';
import { TunnelIntegrity } from '#tunnel/domain/tunnel-integrity/tunnel-integrity.error.ts';
import { TunnelPathEscape } from '#tunnel/domain/tunnel-path-escape/tunnel-path-escape.error.ts';
import { createFakeWriteBackChannel } from '#tunnel/infrastructure/fake-write-back-channel/fake-write-back-channel.adapter.ts';
import { createVerifiedWriteBackChannel } from '#tunnel/infrastructure/verified-write-back-channel/verified-write-back-channel.adapter.ts';

const ROOT = '/repo/.git/rdd';
const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);
const HELLO_SHA = '2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824';

const lying = (overrides: Partial<WriteBackChannel>): WriteBackChannel => ({
  ...createFakeWriteBackChannel(),
  ...overrides,
});

describe('createVerifiedWriteBackChannel: confinement', () => {
  it('passes confined paths through, normalized, and works end to end', async () => {
    const inner = createFakeWriteBackChannel();
    const channel = createVerifiedWriteBackChannel(inner, ROOT);

    await channel.writeAtomic(`${ROOT}/v2/x/../a.json`, bytes('hello'));

    expect(new TextDecoder().decode((await inner.read(`${ROOT}/v2/a.json`))?.bytes)).toBe('hello');
    expect((await channel.read(`${ROOT}/v2/a.json`))?.hash).toBe(HELLO_SHA);
    await expect(channel.stat(`${ROOT}/v2`)).resolves.toEqual({ kind: 'directory', size: 0 });
    await expect(channel.list(`${ROOT}/v2`)).resolves.toEqual(['a.json']);
  });

  it.each([
    ['read', (c: WriteBackChannel, p: string) => c.read(p)],
    ['stat', (c: WriteBackChannel, p: string) => c.stat(p)],
    ['list', (c: WriteBackChannel, p: string) => c.list(p)],
    ['mkdirp', (c: WriteBackChannel, p: string) => c.mkdirp(p)],
    ['writeAtomic', (c: WriteBackChannel, p: string) => c.writeAtomic(p, bytes('x'))],
    ['writeExclusive', (c: WriteBackChannel, p: string) => c.writeExclusive(p, bytes('x'))],
    ['remove', (c: WriteBackChannel, p: string) => c.remove(p)],
    ['acquire', (c: WriteBackChannel, p: string) => c.acquire(p, 'exclusive', 100)],
    ['rename source', (c: WriteBackChannel, p: string) => c.rename(p, `${ROOT}/ok`)],
    ['rename target', (c: WriteBackChannel, p: string) => c.rename(`${ROOT}/ok`, p)],
  ])('refuses %s outside the subtree before anything leaves', async (_name, call) => {
    const inner = createFakeWriteBackChannel();
    const channel = createVerifiedWriteBackChannel(inner, ROOT);

    await expect(call(channel, `${ROOT}/../config`)).rejects.toBeInstanceOf(TunnelPathEscape);
    await expect(call(channel, '/etc/passwd')).rejects.toBeInstanceOf(TunnelPathEscape);

    expect(inner.stats().calls).toBe(0);
  });
});

describe('createVerifiedWriteBackChannel: integrity', () => {
  it('fails a read whose hash does not match the bytes, and accepts a missing file', async () => {
    const channel = createVerifiedWriteBackChannel(
      lying({ read: async () => ({ bytes: bytes('tampered'), hash: HELLO_SHA }) }),
      ROOT,
    );

    await expect(channel.read(`${ROOT}/a`)).rejects.toBeInstanceOf(TunnelIntegrity);
    const missing = createVerifiedWriteBackChannel(lying({ read: async () => undefined }), ROOT);
    await expect(missing.read(`${ROOT}/a`)).resolves.toBeUndefined();
  });

  it('fails a write whose acknowledged hash is not the hash of the bytes sent', async () => {
    const channel = createVerifiedWriteBackChannel(lying({ writeAtomic: async () => ({ hash: HELLO_SHA }) }), ROOT);

    await expect(channel.writeAtomic(`${ROOT}/a`, bytes('other'))).rejects.toBeInstanceOf(TunnelIntegrity);
    await expect(channel.writeAtomic(`${ROOT}/a`, bytes('hello'))).resolves.toEqual({ hash: HELLO_SHA });
  });
});

describe('createVerifiedWriteBackChannel: symlinks', () => {
  const link: ChannelEntry = { kind: 'symlink', size: 0 };

  it('never writes or renames onto a symlink', async () => {
    const writeAtomic = vi.fn(async () => ({ hash: HELLO_SHA }));
    const rename = vi.fn(async () => true);
    const channel = createVerifiedWriteBackChannel(lying({ stat: async () => link, writeAtomic, rename }), ROOT);

    await expect(channel.writeAtomic(`${ROOT}/a`, bytes('hello'))).rejects.toBeInstanceOf(TunnelPathEscape);
    await expect(channel.rename(`${ROOT}/b`, `${ROOT}/a`)).rejects.toBeInstanceOf(TunnelPathEscape);

    expect(writeAtomic).not.toHaveBeenCalled();
    expect(rename).not.toHaveBeenCalled();
  });

  const linkAt =
    (linked: string): WriteBackChannel['stat'] =>
    async (path) =>
      path === linked ? link : { kind: 'directory', size: 0 };

  it('refuses a write that goes through a symlinked directory below the root', async () => {
    const writeAtomic = vi.fn(async () => ({ hash: HELLO_SHA }));
    const writeExclusive = vi.fn(async () => true);
    const channel = createVerifiedWriteBackChannel(
      lying({ stat: linkAt(`${ROOT}/v2`), writeAtomic, writeExclusive }),
      ROOT,
    );

    await expect(channel.writeAtomic(`${ROOT}/v2/x/a`, bytes('hello'))).rejects.toBeInstanceOf(TunnelPathEscape);
    await expect(channel.writeExclusive(`${ROOT}/v2/x/a`, bytes('hello'))).rejects.toBeInstanceOf(TunnelPathEscape);

    expect(writeAtomic).not.toHaveBeenCalled();
    expect(writeExclusive).not.toHaveBeenCalled();
  });

  it('refuses an exclusive write onto a symlink', async () => {
    const writeExclusive = vi.fn(async () => true);
    const channel = createVerifiedWriteBackChannel(lying({ stat: async () => link, writeExclusive }), ROOT);

    await expect(channel.writeExclusive(`${ROOT}/a`, bytes('1'))).rejects.toBeInstanceOf(TunnelPathEscape);
    expect(writeExclusive).not.toHaveBeenCalled();
  });

  it('refuses a rename whose target sits under a symlinked directory', async () => {
    const rename = vi.fn(async () => true);
    const channel = createVerifiedWriteBackChannel(lying({ stat: linkAt(`${ROOT}/v2`), rename }), ROOT);

    await expect(channel.rename(`${ROOT}/b`, `${ROOT}/v2/a`)).rejects.toBeInstanceOf(TunnelPathEscape);
    expect(rename).not.toHaveBeenCalled();
  });

  it('removes a symlink itself, which only unlinks it', async () => {
    const remove = vi.fn(async () => undefined);
    const channel = createVerifiedWriteBackChannel(lying({ stat: async () => link, remove }), ROOT);

    await channel.remove(`${ROOT}/a`);

    expect(remove).toHaveBeenCalledWith(`${ROOT}/a`);
  });

  it('writes and renames over a regular file or a free name', async () => {
    const inner = createFakeWriteBackChannel();
    const channel = createVerifiedWriteBackChannel(inner, ROOT);
    await channel.writeAtomic(`${ROOT}/a`, bytes('one'));
    await channel.writeAtomic(`${ROOT}/a`, bytes('two'));

    await expect(channel.rename(`${ROOT}/a`, `${ROOT}/b`)).resolves.toBe(true);
    await expect(channel.rename(`${ROOT}/a`, `${ROOT}/b`)).resolves.toBe(false);
    expect(new TextDecoder().decode((await channel.read(`${ROOT}/b`))?.bytes)).toBe('two');
  });
});

describe('createVerifiedWriteBackChannel: leases and the rest', () => {
  it('forwards leases, exclusive writes and removal inside the subtree', async () => {
    const channel = createVerifiedWriteBackChannel(createFakeWriteBackChannel(), ROOT);

    const lease = await channel.acquire(`${ROOT}/.lock`, 'exclusive', 1000);
    expect(lease).toBeDefined();
    if (lease === undefined) {
      throw new Error('expected a lease');
    }
    await expect(channel.renew(lease, 1000)).resolves.toBe(true);
    await channel.release(lease);
    await expect(channel.writeExclusive(`${ROOT}/e`, bytes('1'))).resolves.toBe(true);
    await channel.remove(`${ROOT}/e`);
    await expect(channel.stat(`${ROOT}/e`)).resolves.toBeUndefined();
  });
});
