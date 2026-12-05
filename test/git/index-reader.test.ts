import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { after, test } from 'node:test';

import { readIndex } from '../../src/git/index-reader.ts';
import { RepositoryFeatureUnsupportedError } from '../../src/git/errors.ts';
import { commitAll, git, gitPath, initRepo, makeTempDir, removeScratch, write } from '../support/git-fixture.ts';

after(removeScratch);

function lsFilesStage(dir: string): string[] {
  return git(dir, ['ls-files', '-s', '-z'])
    .split('\0')
    .filter((line) => line.length > 0);
}

function render(dir: string): string[] {
  const index = readIndex(readFileSync(gitPath(dir, 'index')));
  return index.entries.map((entry) => `${entry.mode.toString(8).padStart(6, '0')} ${entry.oid} ${entry.stage}\t${entry.path}`);
}

function seed(dir: string): void {
  for (let i = 0; i < 40; i += 1) {
    write(dir, `src/module-${i % 5}/file-${i}.ts`, `export const v${i} = ${i};\n`);
  }
  write(dir, 'README.md', '# fixture\n');
  write(dir, 'run.sh', '#!/bin/sh\n', 0o755);
  commitAll(dir);
}

for (const version of [2, 3, 4]) {
  test(`reads index v${version} with the same entries as git ls-files -s`, () => {
    const dir = initRepo(makeTempDir());
    seed(dir);
    git(dir, ['update-index', '--index-version', String(version)]);
    if (version === 3) {
      write(dir, 'new-intent.txt', 'intent\n');
      git(dir, ['add', '-N', 'new-intent.txt']);
    }
    const index = readIndex(readFileSync(gitPath(dir, 'index')));
    assert.equal(index.version, version === 3 ? 3 : version);
    assert.deepEqual(render(dir), lsFilesStage(dir));
  });
}

test('flags intent-to-add and skip-worktree entries', () => {
  const dir = initRepo(makeTempDir());
  seed(dir);
  git(dir, ['update-index', '--skip-worktree', 'README.md']);
  write(dir, 'later.txt', 'later\n');
  git(dir, ['add', '-N', 'later.txt']);
  const index = readIndex(readFileSync(gitPath(dir, 'index')));
  assert.equal(index.entries.find((entry) => entry.path === 'README.md')?.skipWorktree, true);
  assert.equal(index.entries.find((entry) => entry.path === 'later.txt')?.intentToAdd, true);
  assert.equal(index.entries.find((entry) => entry.path === 'run.sh')?.skipWorktree, false);
});

test('ignores optional uppercase extensions such as TREE and UNTR', () => {
  const dir = initRepo(makeTempDir(), { 'core.untrackedCache': 'true' });
  seed(dir);
  write(dir, 'untracked.txt', 'x\n');
  git(dir, ['status', '--porcelain']);
  const index = readIndex(readFileSync(gitPath(dir, 'index')));
  assert.ok(index.ignoredExtensions.includes('TREE'));
  assert.ok(index.ignoredExtensions.includes('UNTR'));
  assert.deepEqual(render(dir), lsFilesStage(dir));
});

test('rejects the mandatory split-index extension', () => {
  const dir = initRepo(makeTempDir());
  seed(dir);
  git(dir, ['update-index', '--split-index']);
  assert.throws(
    () => readIndex(readFileSync(gitPath(dir, 'index'))),
    (error: unknown) => error instanceof RepositoryFeatureUnsupportedError && error.feature === 'split-index' && error.code === 'repository_feature_unsupported',
  );
});

test('rejects the mandatory sparse-index extension', () => {
  const dir = initRepo(makeTempDir());
  seed(dir);
  git(dir, ['sparse-checkout', 'init', '--cone', '--sparse-index']);
  git(dir, ['sparse-checkout', 'set', 'src/module-0']);
  assert.throws(
    () => readIndex(readFileSync(gitPath(dir, 'index'))),
    (error: unknown) => error instanceof RepositoryFeatureUnsupportedError && error.feature === 'sparse-index',
  );
});
