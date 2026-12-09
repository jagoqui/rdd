import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createNodeExclusiveFileWriter } from '#shared/infrastructure/node-exclusive-file-writer/node-exclusive-file-writer.adapter.ts';
import { createFakeWriteBackChannel } from '#tunnel/infrastructure/fake-write-back-channel/fake-write-back-channel.adapter.ts';
import { createTunnelExclusiveFileWriter } from '#tunnel/infrastructure/tunnel-exclusive-file-writer/tunnel-exclusive-file-writer.adapter.ts';

const root = mkdtempSync(join(tmpdir(), 'rdd-tunnel-writer-'));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const bytes = (text: string): Uint8Array => new TextEncoder().encode(text);

describe.each([
  ['node', () => createNodeExclusiveFileWriter()],
  ['tunnel', () => createTunnelExclusiveFileWriter(createFakeWriteBackChannel())],
])('ExclusiveFileWriter contract: %s', (name, create) => {
  const writer = create();

  it('publishes a new file once and never replaces a published one', async () => {
    const path = join(root, name, 'artifact.json');

    await expect(writer.writeFileExclusive(path, bytes('first'))).resolves.toBe(true);
    await expect(writer.writeFileExclusive(path, bytes('second'))).resolves.toBe(false);
  });

  it('lets exactly one of two concurrent writers win', async () => {
    const path = join(root, name, 'race.json');

    const results = await Promise.all([
      writer.writeFileExclusive(path, bytes('a')),
      writer.writeFileExclusive(path, bytes('b')),
    ]);

    expect(results.filter(Boolean)).toHaveLength(1);
  });
});

describe('createTunnelExclusiveFileWriter', () => {
  it('keeps the first bytes in the connector and does one atomic call per publish', async () => {
    const channel = createFakeWriteBackChannel();
    const writer = createTunnelExclusiveFileWriter(channel);

    await writer.writeFileExclusive('/s/x', bytes('first'));
    await writer.writeFileExclusive('/s/x', bytes('second'));

    expect(new TextDecoder().decode((await channel.read('/s/x'))?.bytes)).toBe('first');
    expect(channel.stats().byOperation['writeExclusive']).toBe(2);
  });
});
