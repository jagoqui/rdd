import { join } from 'node:path';

import type { TreeObjectReader } from '#assessment/application/ports/tree-object-reader.port.ts';
import { readCandidateChanges } from '#assessment/application/read-candidate-changes/read-candidate-changes.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createObjectDatabase } from '#snapshot/infrastructure/object-database/object-database.adapter.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { writeWorktreeFile as write } from '#testing/fixtures/worktree-files/write-worktree-file.fixture.ts';
import { writeWorktreeSymlink } from '#testing/fixtures/worktree-files/write-worktree-symlink.fixture.ts';

const sandbox = createGitSandbox();
const OCTAL = 8;

afterAll(() => sandbox.cleanup());

interface OracleRow {
  readonly additions: number;
  readonly deletions: number;
  readonly binary: boolean;
  readonly oldMode: number | undefined;
  readonly newMode: number | undefined;
}

const modeOf = (raw: string): number | undefined =>
  Number.parseInt(raw, OCTAL) === 0 ? undefined : Number.parseInt(raw, OCTAL);

const oracleRows = (dir: string, base: string, candidate: string): Map<string, OracleRow> => {
  const common = ['-c', 'core.quotepath=off', 'diff', '--no-renames', '--ignore-submodules=none'];
  const numstat = sandbox.git(dir, [...common, '--numstat', base, candidate]);
  const raw = sandbox.git(dir, [...common, '--raw', base, candidate]);
  const modes = new Map<string, [number | undefined, number | undefined]>();
  for (const line of raw.split('\n').filter(Boolean)) {
    const [meta = '', path = ''] = line.split('\t');
    const [oldMode = '', newMode = ''] = meta.slice(1).split(' ');
    modes.set(path, [modeOf(oldMode), modeOf(newMode)]);
  }
  const rows = new Map<string, OracleRow>();
  for (const line of numstat.split('\n').filter(Boolean)) {
    const [added = '', deleted = '', path = ''] = line.split('\t');
    const binary = added === '-';
    const [oldMode, newMode] = modes.get(path) ?? [undefined, undefined];
    rows.set(path, {
      additions: binary ? 0 : Number(added),
      deletions: binary ? 0 : Number(deleted),
      binary,
      oldMode,
      newMode,
    });
  }
  return rows;
};

const readerFor = (dir: string): TreeObjectReader => {
  const fs = createNodeRepositoryFs();
  const database = createObjectDatabase(fs, fs, join(dir, '.git'), 'rdd-assessment-test');
  return {
    readTree: (oid) => database.readTree(oid),
    readBlob: async (oid) => (await database.read(oid)).content,
  };
};

const treeOf = (dir: string, revision: string): string => sandbox.git(dir, ['rev-parse', `${revision}^{tree}`]).trim();

const buildMixedRepository = (): string => {
  const dir = sandbox.initRepo(sandbox.makeTempDir());
  write(dir, 'edit.txt', 'one\ntwo\nthree\nfour\n');
  write(dir, 'tail.txt', 'no newline');
  write(dir, 'gone.txt', 'a\nb\n');
  write(dir, 'blob.bin', Uint8Array.of(0, 1, 2, 3));
  write(dir, 'run.sh', '#!/bin/sh\n');
  write(dir, 'src/deep/keep.txt', 'keep\n');
  write(dir, 'src/deep/edit.ts', 'a\nb\nc\n');
  write(dir, 'swap', 'plain file\n');
  writeWorktreeSymlink(dir, 'link', 'edit.txt');
  const sub = sandbox.initRepo(join(dir, 'vendor/sub'));
  write(sub, 'lib.txt', 'v1\n');
  sandbox.commitAll(sub, 'sub v1');
  sandbox.commitAll(dir, 'base');

  write(dir, 'edit.txt', 'one\nTWO\nthree\nfour\nfive\n');
  write(dir, 'tail.txt', 'no newline\n');
  write(dir, 'added.txt', 'x\ny\nz\n');
  write(dir, 'blob.bin', Uint8Array.of(0, 9, 9, 9, 9));
  write(dir, 'newblob.bin', Uint8Array.of(7, 0, 7));
  write(dir, 'run.sh', '#!/bin/sh\n', 0o755);
  write(dir, 'src/deep/edit.ts', 'a\nc\nd\ne\n');
  write(dir, 'src/new/file.txt', 'n\n');
  write(dir, 'testdata/golden/out.golden', 'g1\ng2\n');
  writeWorktreeSymlink(dir, 'link', 'tail.txt');
  writeWorktreeSymlink(dir, 'swap-link', 'edit.txt');
  writeWorktreeSymlink(dir, 'swap', 'edit.txt');
  write(sub, 'lib.txt', 'v2\n');
  sandbox.commitAll(sub, 'sub v2');
  sandbox.git(dir, ['rm', '-q', '-f', 'gone.txt']);
  sandbox.commitAll(dir, 'candidate');
  return dir;
};

describe('readCandidateChanges against the git oracle', () => {
  it('matches git diff numstat and raw modes for a mixed change set', async () => {
    const dir = buildMixedRepository();
    const [base, candidate] = [treeOf(dir, 'HEAD~1'), treeOf(dir, 'HEAD')];
    const oracle = oracleRows(dir, base, candidate);

    const changes = await readCandidateChanges(readerFor(dir), base, candidate);

    const golden = changes.find((change) => change.stat.path === 'testdata/golden/out.golden');
    expect(golden?.stat).toMatchObject({ additions: 0, deletions: 0, generated: true });
    const comparable = changes.filter((change) => !change.stat.generated);
    expect(comparable.map((change) => change.stat.path)).toEqual(
      [...oracle.keys()].filter((path) => path !== golden?.stat.path),
    );
    for (const change of comparable) {
      const { path, additions, deletions, binary, oldMode, newMode } = change.stat;
      expect({ additions, deletions, binary, oldMode, newMode }, path).toEqual(oracle.get(path));
    }
    expect(changes.map((change) => change.stat.path)).toEqual([...changes.map((change) => change.stat.path)].sort());
  });

  it('reports the contents and sizes of both sides', async () => {
    const dir = buildMixedRepository();
    const changes = await readCandidateChanges(readerFor(dir), treeOf(dir, 'HEAD~1'), treeOf(dir, 'HEAD'));

    const edit = changes.find((change) => change.stat.path === 'edit.txt');
    const modeOnly = changes.find((change) => change.stat.path === 'run.sh');

    expect(edit?.oldSize).toBe(Buffer.byteLength('one\ntwo\nthree\nfour\n'));
    expect(new TextDecoder().decode(await edit?.readNew())).toBe('one\nTWO\nthree\nfour\nfive\n');
    if (process.platform !== 'win32') {
      // Windows has no executable bit, so git there records no mode-only change.
      expect(modeOnly?.stat).toMatchObject({ modeOnly: true, additions: 0, deletions: 0 });
      expect(await modeOnly?.readOld()).toEqual(await modeOnly?.readNew());
    }
  });

  it('finds nothing between identical trees', async () => {
    const dir = buildMixedRepository();
    const tree = treeOf(dir, 'HEAD');

    await expect(readCandidateChanges(readerFor(dir), tree, tree)).resolves.toEqual([]);
  });
});
