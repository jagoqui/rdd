import { createRoutedRepositoryFs } from '#mirror/infrastructure/routed-repository-fs/routed-repository-fs.adapter.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

const bytes = (text: string) => new TextEncoder().encode(text);
const ROOT = '/work/.git/rdd';

const fsOf = (label: string): RepositoryFs => ({
  readFile: vi.fn(async () => bytes(label)),
  readFileIfExists: vi.fn(async () => bytes(label)),
  lstat: vi.fn(async () => undefined),
  readlink: vi.fn(async () => label),
  readdir: vi.fn(async () => [label]),
  mkdir: vi.fn(async () => undefined),
  writeFileAtomic: vi.fn(async () => undefined),
  removeTree: vi.fn(async () => undefined),
});

const setup = () => {
  const mirror = fsOf('mirror');
  const state = fsOf('state');
  return { mirror, state, fs: createRoutedRepositoryFs({ mirror, state, stateRoot: ROOT }) };
};

describe('createRoutedRepositoryFs', () => {
  it.each([
    ROOT,
    `${ROOT}/review-transactions/x.json`,
    `${ROOT}/`,
    `${ROOT}/a/../b`,
    '\\work\\.git\\rdd\\x',
    '/work/.git/RDD/x',
    '/WORK/.git/Rdd',
  ])('reads %s from the write-back channel, never from the mirror', async (path) => {
    const { fs, mirror, state } = setup();

    await expect(fs.readFile(path)).resolves.toEqual(bytes('state'));
    await expect(fs.readFileIfExists(path)).resolves.toEqual(bytes('state'));
    await fs.lstat(path);
    await fs.readdir(path);
    await fs.readlink(path);

    expect(state.readFile).toHaveBeenCalledTimes(1);
    expect(mirror.readFile).not.toHaveBeenCalled();
    expect(mirror.readFileIfExists).not.toHaveBeenCalled();
    expect(mirror.lstat).not.toHaveBeenCalled();
    expect(mirror.readdir).not.toHaveBeenCalled();
    expect(mirror.readlink).not.toHaveBeenCalled();
  });

  it.each(['/work/src/a.ts', '/work/.git/HEAD', '/work/.git/rdd-other/x', `${ROOT}/../objects/ab`, '/work/.git'])(
    'reads %s from the mirror',
    async (path) => {
      const { fs, mirror, state } = setup();

      await expect(fs.readFile(path)).resolves.toEqual(bytes('mirror'));
      await fs.readFileIfExists(path);
      await fs.lstat(path);
      await fs.readdir(path);
      await fs.readlink(path);

      expect(mirror.readFile).toHaveBeenCalledWith(path);
      expect(state.readFile).not.toHaveBeenCalled();
      expect(state.readdir).not.toHaveBeenCalled();
    },
  );

  it('writes state through the channel', async () => {
    const { fs, state } = setup();

    await fs.mkdir(`${ROOT}/objects`);
    await fs.writeFileAtomic(`${ROOT}/x`, bytes('v'));
    await fs.removeTree(`${ROOT}/x`);

    expect(state.mkdir).toHaveBeenCalledWith(`${ROOT}/objects`);
    expect(state.writeFileAtomic).toHaveBeenCalledWith(`${ROOT}/x`, bytes('v'));
    expect(state.removeTree).toHaveBeenCalledWith(`${ROOT}/x`);
  });

  it.each([
    ['mkdir', (fs: RepositoryFs) => fs.mkdir('/work/src')],
    ['write', (fs: RepositoryFs) => fs.writeFileAtomic('/work/src/a.ts', bytes('v'))],
    ['remove', (fs: RepositoryFs) => fs.removeTree('/work/src')],
  ])('refuses to %s on the read-only mirror', async (_name, act) => {
    const { fs, mirror } = setup();

    await expect(act(fs)).rejects.toMatchObject({ code: 'EROFS' });
    expect(mirror.mkdir).not.toHaveBeenCalled();
    expect(mirror.writeFileAtomic).not.toHaveBeenCalled();
    expect(mirror.removeTree).not.toHaveBeenCalled();
  });
});
