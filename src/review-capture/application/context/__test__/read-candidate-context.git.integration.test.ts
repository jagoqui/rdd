import { join } from 'node:path';

import { readCandidateContext } from '#review-capture/application/context/read-candidate-context/read-candidate-context.ts';
import { readChangedLineIndex } from '#review-capture/application/context/read-changed-line-index/read-changed-line-index.ts';
import { createTreeReader } from '#review-capture/infrastructure/tree-reader/tree-reader.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createObjectDatabase } from '#snapshot/infrastructure/object-database/object-database.adapter.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';
import { writeWorktreeSymlink } from '#testing/fixtures/worktree-files/write-worktree-symlink.fixture.ts';

const sandbox = createGitSandbox();
const LIMITS = { promptBudgetBytes: 200 * 1024, diffCapBytes: 4 * 1024 * 1024 };
const DIFF_FLAGS = ['diff', '--no-ext-diff', '--no-color', '--find-renames=50%', '--ignore-submodules=none'];

afterAll(() => sandbox.cleanup());

const treeOf = (dir: string, revision: string): string => sandbox.git(dir, ['rev-parse', `${revision}^{tree}`]).trim();

const trees = (dir: string) => {
  const fs = createNodeRepositoryFs();
  return { trees: createTreeReader(createObjectDatabase(fs, fs, join(dir, '.git'), 'rdd-capture-test')) };
};

const targetOf = (dir: string) => ({
  kind: 'base-diff' as const,
  baseTree: treeOf(dir, 'HEAD~1'),
  candidateTree: treeOf(dir, 'HEAD'),
  identity: `sha256:${'d'.repeat(64)}`,
  pathsDigest: `sha256:${'e'.repeat(64)}`,
});

const longText = (tag: string): string => Array.from({ length: 12 }, (_, line) => `${tag} line ${line}\n`).join('');

const buildRepository = (): string => {
  const dir = sandbox.initRepo(sandbox.makeTempDir());
  write(dir, 'edit.txt', 'one\ntwo\nthree\nfour\n');
  write(dir, 'tail.txt', 'no newline');
  write(dir, 'gone.txt', 'a\nb\n');
  write(dir, 'blob.bin', Uint8Array.of(0, 1, 2, 3));
  write(dir, 'run.sh', '#!/bin/sh\n');
  write(dir, 'moved/original.txt', longText('same'));
  write(dir, 'moved/rewritten.txt', `${longText('keep')}tail one\ntail two\n`);
  write(dir, 'src/deep/edit.ts', 'a\nb\nc\n');
  write(dir, 'dist/app.js', 'old build\n');
  writeWorktreeSymlink(dir, 'link', 'edit.txt');
  sandbox.commitAll(dir, 'base');

  write(dir, 'edit.txt', 'one\nTWO\nthree\nfour\nfive\n');
  write(dir, 'tail.txt', 'no newline\n');
  write(dir, 'added.txt', 'x\ny\nz\n');
  write(dir, 'blob.bin', Uint8Array.of(0, 9, 9, 9, 9));
  write(dir, 'run.sh', '#!/bin/sh\n', 0o755);
  write(dir, 'src/deep/edit.ts', 'a\nc\nd\ne\n');
  write(dir, 'dist/app.js', 'new build\nmore\n');
  writeWorktreeSymlink(dir, 'link', 'tail.txt');
  write(dir, 'renamed/original.txt', longText('same'));
  write(dir, 'renamed/rewritten.txt', `${longText('keep')}other one\nother two\nother three\n`);
  sandbox.git(dir, ['rm', '-q', '-f', 'moved/original.txt', 'moved/rewritten.txt']);
  sandbox.git(dir, ['rm', '-q', '-f', 'gone.txt']);
  sandbox.commitAll(dir, 'candidate');
  return dir;
};

const withoutHunkFunctionContext = (patch: string): string => patch.replace(/^(@@ [^@]+ @@).*$/gmu, '$1');

const gitOutput = (dir: string, extra: ReadonlyArray<string>, pathspec: ReadonlyArray<string> = []): string =>
  sandbox.git(dir, [...DIFF_FLAGS, ...extra, 'HEAD~1', 'HEAD', ...pathspec]);

describe('readCandidateContext against git', () => {
  it('renders the same name-status, numstat and patch as git diff', async () => {
    const dir = buildRepository();

    const outcome = await readCandidateContext(trees(dir), targetOf(dir), LIMITS);

    expect(outcome.kind).toBe('ready');
    if (outcome.kind !== 'ready') {
      return;
    }
    const { context } = outcome;
    expect(context.nameStatus).toBe(gitOutput(dir, ['--name-status']));
    expect(context.numstat).toBe(gitOutput(dir, ['--numstat']));
    expect(context.patch).toBe(
      withoutHunkFunctionContext(gitOutput(dir, ['-U0', '--full-index'], ['--', '.', ':(exclude)dist'])),
    );
    expect(context.omittedPaths).toEqual(['dist/app.js']);
    expect(context.manifest.find((entry) => entry.path === 'dist/app.js')).toMatchObject({ generated: true });
  });

  it('is deterministic: the same trees give the same subject hash and bytes', async () => {
    const dir = buildRepository();

    const first = await readCandidateContext(trees(dir), targetOf(dir), LIMITS);
    const second = await readCandidateContext(trees(dir), targetOf(dir), LIMITS);

    expect(first).toEqual(second);
  });

  it('is over budget instead of truncating when the prompt budget is tiny', async () => {
    const dir = buildRepository();

    const outcome = await readCandidateContext(trees(dir), targetOf(dir), { ...LIMITS, promptBudgetBytes: 100 });

    expect(outcome.kind).toBe('over_budget');
  });

  it('reports an unknown tree as unreadable', async () => {
    const dir = buildRepository();

    await expect(
      readCandidateContext(trees(dir), { ...targetOf(dir), candidateTree: 'f'.repeat(40) }, LIMITS),
    ).resolves.toEqual({ kind: 'unreadable', reason: 'candidate_tree_unreadable' });
  });
});

describe('readChangedLineIndex against git', () => {
  it('lists the added ranges git reports for a modified file and degrades binary files', async () => {
    const dir = buildRepository();

    const index = await readChangedLineIndex(trees(dir), targetOf(dir));

    expect(index.addedLines('src/deep/edit.ts')).toEqual([{ start: 3, end: 4 }]);
    expect(index.lineCount('src/deep/edit.ts')).toBe(4);
    expect(index.isDegraded('blob.bin')).toBe(true);
    expect(index.isDegraded('src/deep/edit.ts')).toBe(false);
    expect(index.lineCount('gone.txt')).toBeUndefined();
  });
});
