import { createFakeWriteBackChannel } from '#tunnel/infrastructure/fake-write-back-channel/fake-write-back-channel.adapter.ts';

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);
const text = (data: Uint8Array | undefined): string | undefined =>
  data === undefined ? undefined : new TextDecoder().decode(data);

describe('createFakeWriteBackChannel: files', () => {
  it('writes atomically, creating parents, and reads back the bytes with their sha256', async () => {
    const channel = createFakeWriteBackChannel();

    const { hash } = await channel.writeAtomic('/repo/.git/rdd/a/b.json', bytes('hello'));

    const read = await channel.read('/repo/.git/rdd/a/b.json');
    expect(text(read?.bytes)).toBe('hello');
    expect(read?.hash).toBe(hash);
    expect(hash).toBe('2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824');
    await expect(channel.stat('/repo/.git/rdd/a')).resolves.toEqual({ kind: 'directory', size: 0 });
    await expect(channel.stat('/repo/.git/rdd/a/b.json')).resolves.toEqual({ kind: 'file', size: 5 });
  });

  it('replaces a file on writeAtomic and answers undefined for a path that is not there', async () => {
    const channel = createFakeWriteBackChannel();
    await channel.writeAtomic('/s/f', bytes('one'));
    await channel.writeAtomic('/s/f', bytes('two'));

    expect(text((await channel.read('/s/f'))?.bytes)).toBe('two');
    await expect(channel.read('/s/none')).resolves.toBeUndefined();
    await expect(channel.stat('/s/none')).resolves.toBeUndefined();
    await expect(channel.list('/s/none')).resolves.toBeUndefined();
  });

  it('hands out copies, so a caller cannot mutate what the connector stores', async () => {
    const channel = createFakeWriteBackChannel();
    const input = bytes('abc');
    await channel.writeAtomic('/s/f', input);
    input[0] = 0;
    const first = await channel.read('/s/f');
    first?.bytes.fill(0);

    expect(text((await channel.read('/s/f'))?.bytes)).toBe('abc');
  });

  it('publishes exclusively once and refuses an existing file or directory', async () => {
    const channel = createFakeWriteBackChannel();

    await expect(channel.writeExclusive('/s/x', bytes('first'))).resolves.toBe(true);
    await expect(channel.writeExclusive('/s/x', bytes('second'))).resolves.toBe(false);
    expect(text((await channel.read('/s/x'))?.bytes)).toBe('first');
    await channel.mkdirp('/s/dir');
    await expect(channel.writeExclusive('/s/dir', bytes('x'))).resolves.toBe(false);
  });

  it('lists the direct children sorted and removes a whole tree, tolerating a missing path', async () => {
    const channel = createFakeWriteBackChannel();
    await channel.writeAtomic('/s/t/b', bytes('1'));
    await channel.writeAtomic('/s/t/a', bytes('1'));
    await channel.writeAtomic('/s/t/sub/c', bytes('1'));
    await channel.writeAtomic('/s/other', bytes('1'));

    await expect(channel.list('/s/t')).resolves.toEqual(['a', 'b', 'sub']);
    await channel.remove('/s/t');
    await expect(channel.stat('/s/t')).resolves.toBeUndefined();
    await expect(channel.stat('/s/t/sub/c')).resolves.toBeUndefined();
    await expect(channel.stat('/s/other')).resolves.toEqual({ kind: 'file', size: 1 });
    await expect(channel.remove('/s/never')).resolves.toBeUndefined();
  });

  it('renames a file, replacing the target, and reports a missing source', async () => {
    const channel = createFakeWriteBackChannel();
    await channel.writeAtomic('/s/a', bytes('A'));
    await channel.writeAtomic('/s/b', bytes('B'));

    await expect(channel.rename('/s/a', '/s/sub/b')).resolves.toBe(true);
    await expect(channel.rename('/s/a', '/s/other')).resolves.toBe(false);
    expect(text((await channel.read('/s/sub/b'))?.bytes)).toBe('A');
    await expect(channel.stat('/s/a')).resolves.toBeUndefined();
    expect(text((await channel.read('/s/b'))?.bytes)).toBe('B');
  });

  it('treats backslashes and a trailing separator as the same path', async () => {
    const channel = createFakeWriteBackChannel();
    await channel.writeAtomic('C:\\repo\\.git\\rdd\\f', bytes('w'));

    expect(text((await channel.read('C:/repo/.git/rdd/f/'))?.bytes)).toBe('w');
  });
});

describe('createFakeWriteBackChannel: leases', () => {
  it('grants one exclusive lease at a time and frees it on release', async () => {
    const channel = createFakeWriteBackChannel();

    const first = await channel.acquire('/s/lock', 'exclusive', 1000);
    await expect(channel.acquire('/s/lock', 'exclusive', 1000)).resolves.toBeUndefined();
    await expect(channel.acquire('/s/lock', 'shared', 1000)).resolves.toBeUndefined();
    if (first === undefined) {
      throw new Error('expected a lease');
    }
    await channel.release(first);

    await expect(channel.acquire('/s/lock', 'exclusive', 1000)).resolves.toMatchObject({ mode: 'exclusive' });
  });

  it('shares a path between shared leases and keeps exclusive out while any is held', async () => {
    const channel = createFakeWriteBackChannel();

    const one = await channel.acquire('/s/lock', 'shared', 1000);
    const two = await channel.acquire('/s/lock', 'shared', 1000);

    expect(one?.id).not.toBe(two?.id);
    await expect(channel.acquire('/s/lock', 'exclusive', 1000)).resolves.toBeUndefined();
  });

  it('expires a lease after its ttl, so a crashed holder cannot block the path forever', async () => {
    let clock = 0;
    const channel = createFakeWriteBackChannel({ now: () => clock });
    const lease = await channel.acquire('/s/lock', 'exclusive', 100);
    if (lease === undefined) {
      throw new Error('expected a lease');
    }

    clock = 99;
    await expect(channel.acquire('/s/lock', 'exclusive', 100)).resolves.toBeUndefined();
    clock = 100;
    await expect(channel.acquire('/s/lock', 'exclusive', 100)).resolves.toBeDefined();
    await expect(channel.renew(lease, 100)).resolves.toBe(false);
  });

  it('renews a live lease for another ttl and releases idempotently', async () => {
    let clock = 0;
    const channel = createFakeWriteBackChannel({ now: () => clock });
    const lease = await channel.acquire('/s/lock', 'exclusive', 100);
    if (lease === undefined) {
      throw new Error('expected a lease');
    }

    clock = 90;
    await expect(channel.renew(lease, 100)).resolves.toBe(true);
    clock = 150;
    await expect(channel.acquire('/s/lock', 'exclusive', 100)).resolves.toBeUndefined();
    await channel.release(lease);
    await channel.release(lease);
    await expect(channel.acquire('/s/lock', 'exclusive', 100)).resolves.toBeDefined();
  });
});

describe('createFakeWriteBackChannel: latency, failures and counters', () => {
  it('waits the simulated round trip before every call', async () => {
    const waits: Array<number> = [];
    const channel = createFakeWriteBackChannel({ latencyMs: 40, sleep: async (ms) => void waits.push(ms) });

    await channel.read('/s/f');
    await channel.mkdirp('/s/d');

    expect(waits).toEqual([40, 40]);
  });

  it('uses a real timer for the round trip when no sleep is injected', async () => {
    const channel = createFakeWriteBackChannel({ latencyMs: 1 });

    await expect(channel.read('/s/f')).resolves.toBeUndefined();
  });

  it('ignores the release of a lease it never granted', async () => {
    const channel = createFakeWriteBackChannel();

    await expect(channel.release({ id: 'x', path: '/s/unknown', mode: 'exclusive' })).resolves.toBeUndefined();
  });

  it('fails a call chosen by the test before it changes anything', async () => {
    const channel = createFakeWriteBackChannel({
      fail: (operation, path) =>
        operation === 'writeAtomic' && path === '/s/f' ? new Error('tunnel down') : undefined,
    });

    await expect(channel.writeAtomic('/s/f', bytes('x'))).rejects.toThrow('tunnel down');
    await expect(channel.read('/s/f')).resolves.toBeUndefined();
  });

  it('counts calls in total and per operation', async () => {
    const channel = createFakeWriteBackChannel();
    await channel.read('/a');
    await channel.read('/b');
    await channel.mkdirp('/c');

    expect(channel.stats()).toEqual({ calls: 3, byOperation: { read: 2, mkdirp: 1 } });
  });
});
