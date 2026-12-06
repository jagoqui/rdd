import { readFileSync } from 'node:fs';

import { readIndex } from '#snapshot/domain/git-index/read-index/read-index.ts';
import { RepositoryFeatureUnsupportedError } from '#snapshot/domain/refusal/repository-feature-unsupported-error/repository-feature-unsupported.error.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';

const sandbox = createGitSandbox();

afterAll(() => sandbox.cleanup());

const readRepositoryIndex = (dir: string) => readIndex(readFileSync(sandbox.gitPath(dir, 'index')));

const lsFilesStage = (dir: string): Array<string> =>
  sandbox
    .git(dir, ['ls-files', '-s', '-z'])
    .split('\0')
    .filter((line) => line.length > 0);

const render = (dir: string): Array<string> =>
  readRepositoryIndex(dir).entries.map(
    (entry) => `${entry.mode.toString(8).padStart(6, '0')} ${entry.oid} ${entry.stage}\t${entry.path}`,
  );

const seededRepository = (config: Readonly<Record<string, string>> = {}): string => {
  const dir = sandbox.initRepo(sandbox.makeTempDir(), config);
  for (let i = 0; i < 40; i += 1) {
    write(dir, `src/module-${i % 5}/file-${i}.ts`, `export const v${i} = ${i};\n`);
  }
  write(dir, 'README.md', '# fixture\n');
  write(dir, 'run.sh', '#!/bin/sh\n', 0o755);
  sandbox.commitAll(dir);
  return dir;
};

const expectRefusal = (dir: string, feature: string): void => {
  const error = (() => {
    try {
      return readRepositoryIndex(dir);
    } catch (thrown) {
      return thrown;
    }
  })();
  expect(error).toBeInstanceOf(RepositoryFeatureUnsupportedError);
  expect(error).toMatchObject({ feature, code: 'repository_feature_unsupported' });
};

describe('readIndex against git ls-files', () => {
  it.each([2, 3, 4])('reads index v%i with the same entries as git ls-files -s', (version) => {
    const dir = seededRepository();
    sandbox.git(dir, ['update-index', '--index-version', String(version)]);
    if (version === 3) {
      write(dir, 'new-intent.txt', 'intent\n');
      sandbox.git(dir, ['add', '-N', 'new-intent.txt']);
    }

    expect(readRepositoryIndex(dir).version).toBe(version);
    expect(render(dir)).toEqual(lsFilesStage(dir));
  });

  it('flags intent-to-add and skip-worktree entries', () => {
    const dir = seededRepository();
    sandbox.git(dir, ['update-index', '--skip-worktree', 'README.md']);
    write(dir, 'later.txt', 'later\n');
    sandbox.git(dir, ['add', '-N', 'later.txt']);
    const entries = readRepositoryIndex(dir).entries;

    expect(entries.find((entry) => entry.path === 'README.md')?.skipWorktree).toBe(true);
    expect(entries.find((entry) => entry.path === 'later.txt')?.intentToAdd).toBe(true);
    expect(entries.find((entry) => entry.path === 'run.sh')?.skipWorktree).toBe(false);
  });

  it('ignores optional uppercase extensions such as TREE and UNTR', () => {
    const dir = seededRepository({ 'core.untrackedCache': 'true' });
    write(dir, 'untracked.txt', 'x\n');
    sandbox.git(dir, ['status', '--porcelain']);

    expect(readRepositoryIndex(dir).ignoredExtensions).toEqual(expect.arrayContaining(['TREE', 'UNTR']));
    expect(render(dir)).toEqual(lsFilesStage(dir));
  });

  it('rejects the mandatory split-index extension', () => {
    const dir = seededRepository();
    sandbox.git(dir, ['update-index', '--split-index']);

    expectRefusal(dir, 'split-index');
  });

  it('rejects the mandatory sparse-index extension', () => {
    const dir = seededRepository();
    sandbox.git(dir, ['sparse-checkout', 'init', '--cone', '--sparse-index']);
    sandbox.git(dir, ['sparse-checkout', 'set', 'src/module-0']);

    expectRefusal(dir, 'sparse-index');
  });
});
