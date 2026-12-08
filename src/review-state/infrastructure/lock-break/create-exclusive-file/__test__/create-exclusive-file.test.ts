import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { sandbox } from '#review-state/infrastructure/file-store-lock/__test__/file-store-lock.harness.ts';
import { createExclusiveFile } from '#review-state/infrastructure/lock-break/create-exclusive-file/create-exclusive-file.ts';

afterAll(() => sandbox.cleanup());

describe('createExclusiveFile', () => {
  it('creates the file with its content and answers true', async () => {
    const path = join(sandbox.makeTempDir('rdd-exclusive-'), 'FILE');

    await expect(createExclusiveFile(path, 'content')).resolves.toBe(true);

    expect(readFileSync(path, 'utf8')).toBe('content');
  });

  it('leaves an existing file untouched and answers false', async () => {
    const path = join(sandbox.makeTempDir('rdd-exclusive-'), 'FILE');
    writeFileSync(path, 'first');

    await expect(createExclusiveFile(path, 'second')).resolves.toBe(false);

    expect(readFileSync(path, 'utf8')).toBe('first');
  });

  it('rethrows any other failure', async () => {
    const path = join(sandbox.makeTempDir('rdd-exclusive-'), 'missing-dir', 'FILE');

    await expect(createExclusiveFile(path, 'content')).rejects.toMatchObject({ code: 'ENOENT' });
  });
});
