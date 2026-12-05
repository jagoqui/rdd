// Test-only helpers. The `git` binary is used here exclusively as an oracle:
// production code under src/ never spawns it (PRD Q05).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative } from 'node:path';

export const EMPTY_TREE = '4b825dc642cb6eb9a060e54bf8d69288fbee4904';

const scratchRoots: string[] = [];

export function makeTempDir(label = 'rdd-f0-'): string {
  const dir = mkdtempSync(join(tmpdir(), label));
  scratchRoots.push(dir);
  return dir;
}

export function removeScratch(): void {
  for (const dir of scratchRoots.splice(0)) {
    rmSync(dir, { recursive: true, force: true });
  }
}

const isolatedHome = mkdtempSync(join(tmpdir(), 'rdd-f0-home-'));
scratchRoots.push(isolatedHome);
writeFileSync(join(isolatedHome, '.gitconfig'), '');

export function gitEnv(extra: Record<string, string> = {}): NodeJS.ProcessEnv {
  return {
    PATH: process.env['PATH'] ?? '',
    HOME: isolatedHome,
    XDG_CONFIG_HOME: join(isolatedHome, '.config'),
    GIT_CONFIG_NOSYSTEM: '1',
    GIT_CONFIG_GLOBAL: join(isolatedHome, '.gitconfig'),
    GIT_AUTHOR_NAME: 'Fixture',
    GIT_AUTHOR_EMAIL: 'fixture@example.invalid',
    GIT_COMMITTER_NAME: 'Fixture',
    GIT_COMMITTER_EMAIL: 'fixture@example.invalid',
    GIT_ADVICE: '0',
    ...extra,
  };
}

export function git(cwd: string, args: string[], options: { env?: Record<string, string>; input?: Buffer | string } = {}): string {
  return execFileSync('git', args, {
    cwd,
    env: gitEnv(options.env),
    input: options.input,
    stdio: ['pipe', 'pipe', 'pipe'],
    maxBuffer: 256 * 1024 * 1024,
  }).toString('utf8');
}

export function initRepo(dir: string, config: Record<string, string> = {}): string {
  mkdirSync(dir, { recursive: true });
  git(dir, ['init', '-q', '-b', 'main']);
  for (const [key, value] of Object.entries(config)) {
    git(dir, ['config', key, value]);
  }
  return dir;
}

export function write(root: string, logicalPath: string, content: string | Buffer, mode?: number): void {
  const target = join(root, logicalPath);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
  if (mode !== undefined) {
    chmodSync(target, mode);
  }
}

export function symlink(root: string, logicalPath: string, targetText: string): void {
  const target = join(root, logicalPath);
  mkdirSync(dirname(target), { recursive: true });
  rmSync(target, { force: true });
  symlinkSync(targetText, target);
}

export function remove(root: string, logicalPath: string): void {
  rmSync(join(root, logicalPath), { recursive: true, force: true });
}

export function commitAll(dir: string, message = 'commit'): void {
  git(dir, ['add', '-A']);
  git(dir, ['commit', '-q', '--allow-empty', '-m', message]);
}

export function gitPath(worktree: string, name: string): string {
  const raw = git(worktree, ['rev-parse', '--git-path', name]).trim();
  return isAbsolute(raw) ? raw : join(worktree, raw);
}

export function gitCommonDir(worktree: string): string {
  const raw = git(worktree, ['rev-parse', '--git-common-dir']).trim();
  return isAbsolute(raw) ? raw : join(worktree, raw);
}

export interface OracleResult {
  baseTree: string;
  candidateTree: string;
  paths: string[];
}

// Mirrors the reference engine (buildCurrentChanges): temp index copied with
// the real index timestamp, `add -u -- .`, `write-tree`, then `diff-tree`.
export function oracleFreeze(worktree: string): OracleResult {
  let baseTree: string;
  try {
    baseTree = git(worktree, ['rev-parse', '--verify', '-q', 'HEAD^{tree}']).trim();
  } catch {
    baseTree = EMPTY_TREE;
  }
  const realIndex = gitPath(worktree, 'index');
  const scratch = makeTempDir('rdd-f0-oracle-');
  const tempIndex = join(scratch, 'index');
  const env = { GIT_INDEX_FILE: tempIndex };
  if (existsSync(realIndex)) {
    copyFileSync(realIndex, tempIndex);
    const stat = statSync(realIndex);
    utimesSync(tempIndex, stat.atime, stat.mtime);
  } else {
    git(worktree, ['read-tree', '--empty'], { env });
  }
  const cached = git(worktree, ['ls-files', '--cached', '-z'], { env });
  if (cached.length > 0) {
    git(worktree, ['add', '-u', '--', '.'], { env });
  }
  const candidateTree = git(worktree, ['write-tree'], { env }).trim();
  const diff = git(worktree, ['diff-tree', '--no-commit-id', '--name-only', '-r', '-z', '--no-renames', '--ignore-submodules=none', baseTree, candidateTree]);
  const paths = diff.split('\0').filter((part) => part.length > 0);
  paths.sort((left, right) => Buffer.compare(Buffer.from(left), Buffer.from(right)));
  return { baseTree, candidateTree, paths };
}

// Fingerprint of every file under the given git directories, except the
// private `rdd/` namespace, so tests can prove nothing else was written.
export function fingerprintGitDirs(dirs: string[], namespace = 'rdd'): Map<string, string> {
  const result = new Map<string, string>();
  for (const root of new Set(dirs)) {
    const walk = (dir: string): void => {
      for (const name of readdirSync(dir)) {
        const full = join(dir, name);
        const rel = relative(root, full);
        if (rel === namespace || rel.startsWith(namespace + '/')) {
          continue;
        }
        const stat = lstatSync(full, { bigint: true });
        if (stat.isDirectory()) {
          walk(full);
          continue;
        }
        const digest = stat.isFile() ? createHash('sha256').update(readFileSync(full)).digest('hex') : 'link';
        result.set(`${root}:${rel}`, `${stat.size}:${stat.mtimeNs}:${digest}`);
      }
    };
    walk(root);
  }
  return result;
}

// Proves every object reachable from `tree` is readable when the private
// store is added as an alternate, before the oracle writes anything itself.
export function assertObjectsComplete(worktree: string, alternate: string, tree: string): void {
  const env = { GIT_ALTERNATE_OBJECT_DIRECTORIES: alternate };
  const listing = git(worktree, ['ls-tree', '-r', '-t', '-z', tree], { env });
  const oids = listing
    .split('\0')
    .filter((line) => line.length > 0)
    .map((line) => line.split('\t')[0]!.split(' '))
    .filter((fields) => fields[1] !== 'commit')
    .map((fields) => fields[2]!);
  if (oids.length === 0) {
    return;
  }
  const check = git(worktree, ['cat-file', '--batch-check'], { env, input: oids.join('\n') + '\n' });
  const missing = check.split('\n').filter((line) => line.endsWith(' missing'));
  if (missing.length > 0) {
    throw new Error(`objects missing from repository + private store: ${missing.join(', ')}`);
  }
}
