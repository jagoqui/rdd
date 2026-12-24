import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { listAllowedRepositories } from '#cross-repository/application/list-allowed-repositories/list-allowed-repositories.use-case.ts';
import { resolveAllowedRepository } from '#cross-repository/application/resolve-allowed-repository/resolve-allowed-repository.use-case.ts';
import { createNodeRootsFs } from '#cross-repository/infrastructure/node-roots-fs/node-roots-fs.adapter.ts';

describe('createNodeRootsFs over a real directory tree', () => {
  let scratch = '';

  beforeEach(async () => {
    scratch = await realpath(await mkdtemp(join(tmpdir(), 'rdd-roots-')));
  });

  afterEach(async () => {
    await rm(scratch, { recursive: true, force: true });
  });

  it('lists repositories and refuses a link that escapes the root', async () => {
    const root = join(scratch, 'root');
    const outside = join(scratch, 'outside');
    await mkdir(join(root, 'inside', '.git'), { recursive: true });
    await mkdir(join(outside, '.git'), { recursive: true });
    await symlink(outside, join(root, 'escape'));
    const ports = createNodeRootsFs();

    expect(await listAllowedRepositories([root], ports)).toEqual({
      kind: 'listed',
      repositories: [{ name: 'inside', root: join(root, 'inside') }],
    });
    expect(await resolveAllowedRepository('escape', [root], ports)).toMatchObject({
      kind: 'refused',
      reason: 'repository_unknown',
    });
  });

  it('refuses a published repository replaced by a link out of the root after listing', async () => {
    const root = join(scratch, 'root');
    const outside = join(scratch, 'outside');
    await mkdir(join(root, 'repo', '.git'), { recursive: true });
    await mkdir(join(outside, '.git'), { recursive: true });
    const ports = createNodeRootsFs();
    const listed = await listAllowedRepositories([root], ports);
    expect(listed).toMatchObject({ kind: 'listed' });

    await rm(join(root, 'repo'), { recursive: true });
    await symlink(outside, join(root, 'repo'));

    expect(await resolveAllowedRepository('repo', [root], ports)).toMatchObject({
      kind: 'refused',
      reason: expect.stringMatching(/repository_unknown|root_escape/),
    });
  });

  it('treats a .git file as a worktree marker', async () => {
    const root = join(scratch, 'root');
    await mkdir(join(root, 'linked'), { recursive: true });
    await writeFile(join(root, 'linked', '.git'), 'gitdir: /somewhere\n');

    expect(await listAllowedRepositories([root], createNodeRootsFs())).toEqual({
      kind: 'listed',
      repositories: [{ name: 'linked', root: join(root, 'linked') }],
    });
  });

  it.skipIf(process.platform === 'win32')('classifies a socket as neither a file nor a directory', async () => {
    const path = join(scratch, 'sock');
    const server = createServer();
    await new Promise<void>((done) => server.listen(path, done));
    try {
      expect(await createNodeRootsFs().lstat(path)).toEqual({ kind: 'other' });
      expect(await createNodeRootsFs().lstat(join(scratch, 'absent'))).toBeUndefined();
    } finally {
      await new Promise((done) => server.close(done));
    }
  });
});
