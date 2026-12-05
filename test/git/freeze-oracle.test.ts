// F0 exit criterion (PRD §16): the JS freeze must produce the same candidate
// tree as `git add -u && git write-tree` on a temp index, and the same
// changed paths as `git diff-tree`, without writing outside `<ns>/`.
import assert from 'node:assert/strict';
import { chmodSync, existsSync, readFileSync, rmSync, statSync, symlinkSync } from 'node:fs';
import { join } from 'node:path';
import { after, describe, test } from 'node:test';

import { createLatencyFs } from '../../src/adapters/fs/latency-fs.ts';
import { createNodeFs } from '../../src/adapters/fs/node-fs.ts';
import { pathsDigest, snapshotIdentity } from '../../src/domain/identity.ts';
import { RepositoryFeatureUnsupportedError } from '../../src/git/errors.ts';
import { freezeCurrentChanges, type FreezeResult } from '../../src/git/freeze.ts';
import type { RepositoryFs } from '../../src/ports/repository-fs.ts';
import {
  assertObjectsComplete,
  commitAll,
  EMPTY_TREE,
  fingerprintGitDirs,
  git,
  gitCommonDir,
  gitPath,
  initRepo,
  makeTempDir,
  oracleFreeze,
  remove,
  removeScratch,
  symlink,
  write,
} from '../support/git-fixture.ts';

after(removeScratch);

async function assertMatchesOracle(worktree: string, fs: RepositoryFs = createNodeFs()): Promise<FreezeResult> {
  const realIndex = gitPath(worktree, 'index');
  const gitDirs = [gitCommonDir(worktree), join(gitPath(worktree, 'HEAD'), '..')];
  const before = fingerprintGitDirs(gitDirs);
  const indexMtime = statSync(realIndex, { bigint: true }).mtimeNs;

  const result = await freezeCurrentChanges({ worktree, fs });

  // I1 / S3: nothing outside <ns>/ changed, the real index included.
  assert.deepEqual(fingerprintGitDirs(gitDirs), before);
  assert.equal(statSync(realIndex, { bigint: true }).mtimeNs, indexMtime);
  assertObjectsComplete(worktree, join(gitCommonDir(worktree), 'rdd', 'objects'), result.candidateTree);

  const oracle = oracleFreeze(worktree);
  assert.equal(result.baseTree, oracle.baseTree, 'base tree');
  assert.equal(result.candidateTree, oracle.candidateTree, 'candidate tree');
  assert.deepEqual(result.paths, oracle.paths, 'changed paths');
  assert.equal(result.pathsDigest, pathsDigest(oracle.paths));
  assert.equal(
    result.identity,
    snapshotIdentity({ kind: 'current-changes', baseTree: oracle.baseTree, candidateTree: oracle.candidateTree, pathsDigest: pathsDigest(oracle.paths) }),
  );
  return result;
}

async function assertUnsupported(worktree: string, feature: string, path?: string): Promise<void> {
  await assert.rejects(freezeCurrentChanges({ worktree, fs: createNodeFs() }), (error: unknown) => {
    assert.ok(error instanceof RepositoryFeatureUnsupportedError, String(error));
    assert.equal(error.code, 'repository_feature_unsupported');
    assert.equal(error.feature, feature);
    if (path !== undefined) {
      assert.ok(error.paths.includes(path), `paths ${JSON.stringify(error.paths)} include ${path}`);
    }
    return true;
  });
}

describe('five oracle repositories', () => {
  test('repo 1: basic edits, modes, symlinks, sort edges and gitlinks', async () => {
    const dir = initRepo(makeTempDir());
    write(dir, 'a.txt', 'a.txt\n');
    write(dir, 'a-b/x', 'x\n');
    write(dir, 'a/b/c.txt', 'c\n');
    write(dir, 'docs/keep.md', 'keep\n');
    write(dir, 'docs/delete.md', 'delete\n');
    write(dir, 'bin/tool', '#!/bin/sh\necho hi\n');
    write(dir, 'ñandú/ünïcode.txt', 'unicode\n');
    symlink(dir, 'link', 'a.txt');
    const sub = initRepo(join(dir, 'vendor/sub'));
    write(sub, 'lib.txt', 'v1\n');
    commitAll(sub, 'sub v1');
    commitAll(dir, 'base');

    write(dir, 'a/b/c.txt', 'changed\n');
    remove(dir, 'docs/delete.md');
    write(dir, 'bin/tool', '#!/bin/sh\necho hi\n', 0o755);
    symlink(dir, 'link', 'a-b/x');
    write(dir, 'a.txt', 'staged\n');
    git(dir, ['add', 'a.txt']);
    write(dir, 'a.txt', 'staged then edited\n');
    write(dir, 'untracked.txt', 'never part of current-changes\n');
    write(sub, 'lib.txt', 'v2\n');
    commitAll(sub, 'sub v2');

    const result = await assertMatchesOracle(dir);
    assert.ok(result.paths.includes('vendor/sub'), 'gitlink moved to the submodule HEAD');
  });

  test('repo 2: index v3 with intent-to-add and an unresolved merge conflict', async () => {
    const dir = initRepo(makeTempDir());
    write(dir, 'conflict.txt', 'base\n');
    write(dir, 'other.txt', 'other\n');
    commitAll(dir, 'base');
    git(dir, ['switch', '-q', '-c', 'side']);
    write(dir, 'conflict.txt', 'side\n');
    commitAll(dir, 'side');
    git(dir, ['switch', '-q', 'main']);
    write(dir, 'conflict.txt', 'main\n');
    commitAll(dir, 'main');
    assert.throws(() => git(dir, ['merge', '-q', 'side']));
    write(dir, 'conflict.txt', 'resolved in worktree\n');
    write(dir, 'intent.txt', 'declared with add -N\n');
    git(dir, ['add', '-N', 'intent.txt']);
    write(dir, 'other.txt', 'other changed\n');

    const result = await assertMatchesOracle(dir);
    assert.ok(result.paths.includes('intent.txt'));
    assert.ok(result.paths.includes('conflict.txt'));
  });

  test('repo 3: index v4 with prefix-compressed paths and optional extensions', async () => {
    const dir = initRepo(makeTempDir(), { 'core.untrackedCache': 'true' });
    for (let i = 0; i < 300; i += 1) {
      write(dir, `packages/pkg-${i % 7}/src/deep/nested/file-${String(i).padStart(3, '0')}.ts`, `export const n = ${i};\n`);
    }
    commitAll(dir, 'base');
    git(dir, ['update-index', '--index-version', '4']);
    for (let i = 0; i < 300; i += 37) {
      write(dir, `packages/pkg-${i % 7}/src/deep/nested/file-${String(i).padStart(3, '0')}.ts`, `export const n = ${i * 2};\n`);
    }
    remove(dir, 'packages/pkg-3/src/deep/nested/file-003.ts');
    write(dir, 'scratch.txt', 'untracked\n');
    git(dir, ['status', '--porcelain']);

    await assertMatchesOracle(dir);
  });

  test('repo 4: CRLF with core.autocrlf and text, eol, -text and binary attributes', async () => {
    const dir = initRepo(makeTempDir(), { 'core.autocrlf': 'true' });
    write(dir, '.gitattributes', ['*.txt text', '*.bat eol=crlf', '*.png binary', 'raw.dat -text', 'auto/*.md text=auto', ''].join('\n'));
    write(dir, 'notes.txt', 'one\ntwo\n');
    write(dir, 'run.bat', 'echo one\n');
    write(dir, 'image.png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    write(dir, 'raw.dat', 'raw\n');
    write(dir, 'auto/readme.md', 'auto\n');
    write(dir, 'plain.cfg', 'plain\n');
    write(dir, 'legacy.ini', 'already\r\ncrlf\r\n');
    git(dir, ['-c', 'core.autocrlf=false', 'add', 'legacy.ini']);
    commitAll(dir, 'base');

    write(dir, 'notes.txt', 'one\r\ntwo\r\nthree\r\n');
    write(dir, 'run.bat', 'echo one\r\necho two\r\n');
    write(dir, 'image.png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x0d, 0x0a]));
    write(dir, 'raw.dat', 'raw\r\nstays\r\n');
    write(dir, 'auto/readme.md', 'auto\r\nchanged\r\n');
    write(dir, 'plain.cfg', 'plain\r\nchanged\r\n');
    write(dir, 'legacy.ini', 'already\r\ncrlf\r\nkept\r\n');
    write(dir, 'lonecr.cfg', 'lone\rcr\r\n');
    git(dir, ['add', '-N', 'lonecr.cfg']);

    await assertMatchesOracle(dir);
  });

  test('repo 5: linked worktree with its own index and HEAD', async () => {
    const main = initRepo(makeTempDir());
    write(main, 'shared.txt', 'shared\n');
    write(main, 'feature.txt', 'feature v0\n');
    commitAll(main, 'base');
    const worktree = join(makeTempDir(), 'wt');
    git(main, ['worktree', 'add', '-q', '-b', 'feature', worktree]);
    write(worktree, 'feature.txt', 'feature v1\n');
    commitAll(worktree, 'feature commit');
    write(worktree, 'feature.txt', 'feature v2 uncommitted\n');
    write(worktree, 'shared.txt', 'edited only in the worktree\n');
    write(main, 'shared.txt', 'edited only in main\n');

    const result = await assertMatchesOracle(worktree);
    assert.deepEqual(result.paths, ['feature.txt', 'shared.txt']);
  });
});

describe('edge cases', () => {
  test('unborn branch uses the empty tree as base', async () => {
    const dir = initRepo(makeTempDir());
    write(dir, 'first.txt', 'first\n');
    git(dir, ['add', 'first.txt']);
    write(dir, 'first.txt', 'first edited\n');
    const result = await assertMatchesOracle(dir);
    assert.equal(result.baseTree, EMPTY_TREE);
  });

  test('a skip-worktree entry that does not change is accepted', async () => {
    const dir = initRepo(makeTempDir());
    write(dir, 'sparse.txt', 'kept\n');
    write(dir, 'edited.txt', 'v1\n');
    commitAll(dir, 'base');
    git(dir, ['update-index', '--skip-worktree', 'sparse.txt']);
    remove(dir, 'sparse.txt');
    write(dir, 'edited.txt', 'v2\n');
    await assertMatchesOracle(dir);
  });

  test('a filter attribute on an untouched path is accepted', async () => {
    const dir = initRepo(makeTempDir());
    write(dir, '.gitattributes', '*.bin filter=lfs diff=lfs merge=lfs -text\n');
    write(dir, 'asset.bin', 'pointer\n');
    write(dir, 'code.ts', 'v1\n');
    commitAll(dir, 'base');
    write(dir, 'code.ts', 'v2\n');
    await assertMatchesOracle(dir);
  });

  test('the same freeze over a simulated remote FS yields the same identity', async () => {
    const dir = initRepo(makeTempDir());
    write(dir, 'src/a.ts', 'a\n');
    write(dir, 'src/b.ts', 'b\n');
    commitAll(dir, 'base');
    write(dir, 'src/a.ts', 'a2\n');
    const latency = createLatencyFs(createNodeFs(), { latencyMs: 1 });
    const result = await assertMatchesOracle(dir, latency);
    assert.ok(latency.stats().calls > 0);
    assert.equal(result.paths.length, 1);
  });
});

describe('unsupported features are refused, never approximated', () => {
  test('a skip-worktree entry that changes', async () => {
    const dir = initRepo(makeTempDir());
    write(dir, 'sparse.txt', 'v1\n');
    commitAll(dir, 'base');
    write(dir, 'sparse.txt', 'v2\n');
    git(dir, ['add', 'sparse.txt']);
    git(dir, ['update-index', '--skip-worktree', 'sparse.txt']);
    await assertUnsupported(dir, 'skip-worktree', 'sparse.txt');
  });

  for (const [attribute, feature] of [
    ['filter=lfs', 'filter'],
    ['ident', 'ident'],
    ['working-tree-encoding=ISO-8859-1', 'working-tree-encoding'],
  ] as const) {
    test(`the ${feature} attribute on a changed path`, async () => {
      const dir = initRepo(makeTempDir());
      write(dir, '.gitattributes', `*.dat ${attribute}\n`);
      write(dir, 'file.dat', 'v1\n');
      commitAll(dir, 'base');
      write(dir, 'file.dat', 'v2 changed\n');
      await assertUnsupported(dir, feature, 'file.dat');
    });
  }

  test('a split index', async () => {
    const dir = initRepo(makeTempDir());
    write(dir, 'a.txt', 'a\n');
    commitAll(dir, 'base');
    git(dir, ['update-index', '--split-index']);
    await assertUnsupported(dir, 'split-index');
  });

  test('the real index is not modified when a freeze is refused', async () => {
    const dir = initRepo(makeTempDir());
    write(dir, 'sparse.txt', 'v1\n');
    commitAll(dir, 'base');
    write(dir, 'sparse.txt', 'v2\n');
    git(dir, ['add', 'sparse.txt']);
    git(dir, ['update-index', '--skip-worktree', 'sparse.txt']);
    const before = readFileSync(gitPath(dir, 'index'));
    await assertUnsupported(dir, 'skip-worktree');
    assert.deepEqual(readFileSync(gitPath(dir, 'index')), before);
  });
});

describe('verifier probes (regression)', () => {
  test('P1: subdir attributes override, text=auto eol=crlf, filemode=false chmod, symlink to file, spaces and non-ASCII', async () => {
    const dir = initRepo(makeTempDir(), { 'core.filemode': 'false' });
    write(dir, '.gitattributes', '*.txt text\n*.md text=auto eol=crlf\n');
    write(dir, 'sub dir/.gitattributes', '*.txt -text\n');
    write(dir, 'sub dir/ñ ü/file with spaces.txt', 'one\n');
    write(dir, 'root.txt', 'root\n');
    write(dir, 'doc.md', 'doc\n');
    write(dir, 'tool.sh', 'echo\n');
    symlink(dir, 'ln', 'root.txt');
    commitAll(dir, 'base');
    write(dir, 'sub dir/ñ ü/file with spaces.txt', 'one\r\ntwo\r\n');
    write(dir, 'root.txt', 'root\r\nedit\r\n');
    write(dir, 'doc.md', 'doc\r\nedit\r\n');
    chmodSync(join(dir, 'tool.sh'), 0o755);
    rmSync(join(dir, 'ln'));
    write(dir, 'ln', 'now a regular file\n');
    await assertMatchesOracle(dir);
  });

  test('P2: a directory replaced by a symlink drops its tracked children and is never followed', async () => {
    const dir = initRepo(makeTempDir());
    write(dir, 'a/x.txt', 'original\n');
    write(dir, 'keep.txt', 'keep\n');
    commitAll(dir, 'base');
    write(dir, 'b/x.txt', 'content reached through a symlinked directory\n');
    remove(dir, 'a');
    symlinkSync('b', join(dir, 'a'));
    const result = await assertMatchesOracle(dir);
    assert.deepEqual(result.paths, ['a/x.txt']);
  });

  test('P3: a tracked file replaced by a nested repository becomes a gitlink', async () => {
    const dir = initRepo(makeTempDir());
    write(dir, 'vendor/lib', 'was a file\n');
    commitAll(dir, 'base');
    remove(dir, 'vendor/lib');
    const sub = initRepo(join(dir, 'vendor/lib'));
    write(sub, 'f.txt', 'x\n');
    commitAll(sub, 'sub');
    await assertMatchesOracle(dir);
  });

  test('P4: deleted .gitattributes while a text file gains CRLF', async () => {
    const dir = initRepo(makeTempDir());
    write(dir, '.gitattributes', '*.txt text\n');
    write(dir, 'notes.txt', 'one\n');
    commitAll(dir, 'base');
    remove(dir, '.gitattributes');
    write(dir, 'notes.txt', 'one\r\ntwo\r\n');
    await assertMatchesOracle(dir);
  });

  test('P5: a gitlink replaced by a regular file', async () => {
    const dir = initRepo(makeTempDir());
    const sub = initRepo(join(dir, 'mod'));
    write(sub, 'f.txt', 'x\n');
    commitAll(sub, 'sub');
    write(dir, 'top.txt', 't\n');
    commitAll(dir, 'base');
    rmSync(join(dir, 'mod'), { recursive: true, force: true });
    write(dir, 'mod', 'now a file\n');
    await assertMatchesOracle(dir);
  });

  test('P7: a refused freeze creates no <ns>/ directory', async () => {
    const dir = initRepo(makeTempDir());
    write(dir, '.gitattributes', '*.dat filter=lfs\n');
    write(dir, 'file.dat', 'v1\n');
    write(dir, 'other.txt', 'v1\n');
    commitAll(dir, 'base');
    write(dir, 'file.dat', 'v2\n');
    write(dir, 'other.txt', 'v2 new blob\n');
    await assertUnsupported(dir, 'filter', 'file.dat');
    assert.equal(existsSync(join(gitCommonDir(dir), 'rdd')), false);
  });

  test('an unsafe namespace is rejected before any read or write', async () => {
    const dir = initRepo(makeTempDir());
    write(dir, 'a.txt', 'a\n');
    commitAll(dir, 'base');
    for (const namespace of ['', '..', 'a/b', '.']) {
      await assert.rejects(freezeCurrentChanges({ worktree: dir, fs: createNodeFs(), namespace }), /namespace/);
    }
  });
});
