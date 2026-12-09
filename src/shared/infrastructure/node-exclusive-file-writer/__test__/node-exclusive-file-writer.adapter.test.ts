import { promises as fsp, readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { createNodeExclusiveFileWriter } from '#shared/infrastructure/node-exclusive-file-writer/node-exclusive-file-writer.adapter.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';

const sandbox = createGitSandbox();
const writer = createNodeExclusiveFileWriter();

afterAll(() => sandbox.cleanup());

describe('createNodeExclusiveFileWriter', () => {
  it('publishes a new read-only file, creating its directory, and leaves no temporary file behind', async () => {
    const directory = join(sandbox.makeTempDir('rdd-exclusive-'), 'a', 'b');
    const target = join(directory, 'gen-0000000001.json');

    await expect(writer.writeFileExclusive(target, new Uint8Array([1, 2, 3]))).resolves.toBe(true);

    expect(readFileSync(target)).toEqual(Buffer.from([1, 2, 3]));
    expect(statSync(target).mode & 0o777).toBe(0o444);
    expect(readdirSync(directory)).toEqual(['gen-0000000001.json']);
  });

  it('never replaces an existing file and reports the lost race', async () => {
    const directory = sandbox.makeTempDir('rdd-exclusive-');
    const target = join(directory, 'gen-0000000001.json');
    const results = await Promise.all([
      writer.writeFileExclusive(target, new Uint8Array([1])),
      writer.writeFileExclusive(target, new Uint8Array([2])),
    ]);

    expect(results.toSorted()).toEqual([false, true]);
    expect([[1], [2]]).toContainEqual([...readFileSync(target)]);
    expect(readdirSync(directory)).toEqual(['gen-0000000001.json']);
  });

  it('rethrows any other failure after removing its temporary file', async () => {
    const directory = sandbox.makeTempDir('rdd-exclusive-');

    await expect(
      writer.writeFileExclusive(join(directory, 'x'.repeat(300)), new Uint8Array([1])),
    ).rejects.toMatchObject({
      // Windows reports a name past its limit as a missing path.
      code: process.platform === 'win32' ? 'ENOENT' : 'ENAMETOOLONG',
    });
    expect(readdirSync(directory)).toEqual([]);
  });

  describe('when a directory cannot be opened to be synced', () => {
    const refuseDirectoryOpen = (directory: string, code: string) => {
      const open = fsp.open.bind(fsp);
      vi.spyOn(fsp, 'open').mockImplementation(async (path, ...rest) => {
        if (path === directory) {
          throw Object.assign(new Error(code), { code });
        }
        return open(path, ...rest);
      });
    };

    afterEach(() => {
      vi.restoreAllMocks();
    });

    it.each(['EISDIR', 'EPERM'])('publishes anyway on Windows, where %s is how that is reported', async (code) => {
      const directory = sandbox.makeTempDir('rdd-exclusive-');
      const target = join(directory, 'gen-0000000001.json');
      refuseDirectoryOpen(directory, code);

      await expect(
        createNodeExclusiveFileWriter('win32').writeFileExclusive(target, new Uint8Array([7])),
      ).resolves.toBe(true);

      expect(readFileSync(target)).toEqual(Buffer.from([7]));
    });

    it('keeps the failure on Linux, where a directory that cannot be synced is a real error', async () => {
      const directory = sandbox.makeTempDir('rdd-exclusive-');
      refuseDirectoryOpen(directory, 'EISDIR');

      await expect(
        createNodeExclusiveFileWriter('linux').writeFileExclusive(join(directory, 'a.json'), new Uint8Array([7])),
      ).rejects.toMatchObject({ code: 'EISDIR' });
    });
  });
});
