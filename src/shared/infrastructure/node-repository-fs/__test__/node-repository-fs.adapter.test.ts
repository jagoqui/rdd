import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';

const root = mkdtempSync(join(tmpdir(), 'rdd-node-fs-'));
const fs = createNodeRepositoryFs();
const tooLong = join(root, 'x'.repeat(300));

afterAll(() => rmSync(root, { recursive: true, force: true }));

describe('createNodeRepositoryFs', () => {
  beforeAll(() => {
    mkdirSync(join(root, 'dir'));
    writeFileSync(join(root, 'dir', 'file.txt'), 'content');
    symlinkSync('dir/file.txt', join(root, 'link'));
  });

  it('reads files, links and directories', async () => {
    await expect(fs.readFile(join(root, 'dir', 'file.txt'))).resolves.toEqual(Buffer.from('content'));
    await expect(fs.readFileIfExists(join(root, 'dir', 'file.txt'))).resolves.toEqual(Buffer.from('content'));
    await expect(fs.readlink(join(root, 'link'))).resolves.toBe('dir/file.txt');
    await expect(fs.readdir(join(root, 'dir'))).resolves.toEqual(['file.txt']);
  });

  it('answers undefined for missing paths and paths under a file', async () => {
    await expect(fs.readFileIfExists(join(root, 'missing'))).resolves.toBeUndefined();
    await expect(fs.lstat(join(root, 'dir', 'file.txt', 'child'))).resolves.toBeUndefined();
  });

  it('removes a directory tree including read-only files and tolerates a missing path', async () => {
    const tree = join(root, 'tree');
    await fs.writeFileAtomic(join(tree, 'nested', 'record.json'), Buffer.from('{}'));
    await fs.removeTree(tree);
    await expect(fs.lstat(tree)).resolves.toBeUndefined();
    await expect(fs.removeTree(tree)).resolves.toBeUndefined();
  });

  it('rethrows any other error', async () => {
    await expect(fs.readFileIfExists(join(root, 'dir'))).rejects.toMatchObject({ code: 'EISDIR' });
  });

  it.skipIf(process.platform === 'win32')('rethrows a name that is too long for the file system', async () => {
    await expect(fs.lstat(tooLong)).rejects.toMatchObject({ code: 'ENAMETOOLONG' });
  });

  it('reports the kind and the 32-bit stat fields git stores in the index', async () => {
    const file = await fs.lstat(join(root, 'dir', 'file.txt'));
    const native = statSync(join(root, 'dir', 'file.txt'), { bigint: true });

    const ino = process.platform === 'win32' ? 0 : Number(native.ino & 0xffffffffn);
    expect(file).toMatchObject({ kind: 'file', size: 7, ino });
    expect(file?.mtimeSec).toBe(Number(native.mtimeNs / 1_000_000_000n));
    expect((await fs.lstat(join(root, 'dir')))?.kind).toBe('directory');
    expect((await fs.lstat(join(root, 'link')))?.kind).toBe('symlink');
  });

  it.skipIf(process.platform === 'win32')('reports a device as another kind', async () => {
    expect((await fs.lstat('/dev/null'))?.kind).toBe('other');
  });

  it('creates directories and replaces files atomically with read-only permissions', async () => {
    const target = join(root, 'store', 'ab', 'cdef');
    await fs.mkdir(join(root, 'made', 'deep'));
    await fs.writeFileAtomic(target, new Uint8Array([1, 2, 3]));

    expect(statSync(join(root, 'made', 'deep')).isDirectory()).toBe(true);
    expect(readFileSync(target)).toEqual(Buffer.from([1, 2, 3]));
    expect(statSync(target).mode & 0o777).toBe(process.platform === 'win32' ? 0o666 : 0o444);
  });

  it('leaves no temporary file behind when the destination cannot be replaced', async () => {
    const blocked = join(root, 'blocked');
    mkdirSync(blocked);

    await expect(fs.writeFileAtomic(blocked, new Uint8Array([1]))).rejects.toThrow();

    expect(readdirSync(root).filter((name) => name.startsWith('.tmp-'))).toEqual([]);
  });

  it('writes without the read-only attribute on Windows, which would block replacing the file later', async () => {
    const windows = createNodeRepositoryFs('win32');
    const target = join(root, 'windows', 'record.json');

    await windows.writeFileAtomic(target, new Uint8Array([1]));
    await windows.writeFileAtomic(target, new Uint8Array([2]));

    expect(readFileSync(target)).toEqual(Buffer.from([2]));
    expect(statSync(target).mode & 0o200).toBe(0o200);
  });
});

describe('createNodeRepositoryFs stat on Windows', () => {
  it('reports the fields git for Windows stores: no inode, owner or group, and the creation time as ctime', async () => {
    const native = statSync(join(root, 'dir', 'file.txt'), { bigint: true });

    const stat = await createNodeRepositoryFs('win32').lstat(join(root, 'dir', 'file.txt'));

    expect(stat).toMatchObject({ ino: 0, uid: 0, gid: 0, dev: 0 });
    expect(stat?.ctimeSec).toBe(Number(native.birthtimeNs / 1_000_000_000n));
    expect(stat?.mtimeSec).toBe(Number(native.mtimeNs / 1_000_000_000n));
  });

  it('reads a link target with the slashes git stores', async () => {
    symlinkSync('dir\\file.txt', join(root, 'backslash-link'));

    await expect(createNodeRepositoryFs('win32').readlink(join(root, 'backslash-link'))).resolves.toBe('dir/file.txt');
    await expect(createNodeRepositoryFs('linux').readlink(join(root, 'backslash-link'))).resolves.toBe('dir\\file.txt');
  });
});

describe('createNodeRepositoryFs realpath', () => {
  it('resolves a path through a symlink to its real spelling and answers undefined for a missing path', async () => {
    symlinkSync(join(root, 'dir'), join(root, 'dir-link'), 'dir');

    await expect(fs.realpath?.(join(root, 'dir-link', 'file.txt'))).resolves.toBe(
      realpathSync.native(join(root, 'dir', 'file.txt')),
    );
    await expect(fs.realpath?.(join(root, 'missing'))).resolves.toBeUndefined();
  });
});
