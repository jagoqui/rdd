import { dirname, join, resolve } from 'node:path';

import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { isDefined } from '#shared/domain/is-defined/is-defined.ts';
import type { DiscoverUntrackedRequest } from '#snapshot/application/discover-untracked/discover-untracked.model.ts';
import { compareBytes } from '#snapshot/domain/bytes/compare-bytes/compare-bytes.ts';
import { canonicalUntrackedPaths } from '#snapshot/domain/untracked/canonical-untracked-paths/canonical-untracked-paths.ts';
import { decideIgnore } from '#snapshot/domain/untracked/decide-ignore/decide-ignore.ts';
import { parseIgnoreRules } from '#snapshot/domain/untracked/parse-ignore-rules/parse-ignore-rules.ts';
import type { IgnoreLayer } from '#snapshot/domain/untracked/untracked.model.ts';
import { UntrackedScopeRefusalError } from '#snapshot/domain/untracked/untracked-scope-refusal-error/untracked-scope-refusal.error.ts';

interface WalkContext {
  readonly fs: RepositoryFs;
  readonly worktree: string;
  readonly tracked: ReadonlySet<string>;
  readonly lower: ReadonlyArray<IgnoreLayer>;
  readonly linkedWorktrees: ReadonlySet<string>;
  readonly found: Array<string>;
}

const decoder = new TextDecoder();

const ACCESS_ERRORS = new Set(['EACCES', 'EPERM', 'EISDIR', 'ENOTDIR']);

// Git only warns about a directory or an ignore file it cannot open and goes on; so does the inventory.
const unlessAccess = async <Value>(read: Promise<Value>, otherwise: Value): Promise<Value> => {
  try {
    return await read;
  } catch (error) {
    if (error instanceof Error && 'code' in error && typeof error.code === 'string' && ACCESS_ERRORS.has(error.code)) {
      return otherwise;
    }
    throw error;
  }
};

const readLayer = async (fs: RepositoryFs, file: string, base: string): Promise<IgnoreLayer | undefined> => {
  const bytes = await unlessAccess(fs.readFileIfExists(file), undefined);
  return bytes === undefined ? undefined : { base, rules: parseIgnoreRules(decoder.decode(bytes)) };
};

// Git records the real path of a worktree, while the walk may reach it through a symlink (macOS `/var`) or a Windows
// short name, so both sides are compared canonically when the file system can say what that is.
const canonical = async (fs: RepositoryFs, path: string): Promise<string> =>
  (await fs.realpath?.(path)) ?? resolve(path);

// Linked worktrees of this repository register `<commonDir>/worktrees/<id>/gitdir`, which names `<worktree>/.git`.
const registeredWorktrees = async (fs: RepositoryFs, commonDir: string): Promise<ReadonlySet<string>> => {
  const root = join(commonDir, 'worktrees');
  if ((await fs.lstat(root)) === undefined) {
    return new Set();
  }
  const ids = await fs.readdir(root);
  const files = await Promise.all(ids.map((id) => fs.readFileIfExists(join(root, id, 'gitdir'))));
  const worktrees = files.filter(isDefined).map((bytes) => dirname(decoder.decode(bytes).trim()));
  return new Set(await Promise.all(worktrees.map((path) => canonical(fs, path))));
};

const isIgnored = (context: WalkContext, upper: ReadonlyArray<IgnoreLayer>, path: string, isDirectory: boolean) =>
  decideIgnore([...upper, ...context.lower], path, isDirectory) === 'ignored';

const visitDirectory = async (context: WalkContext, upper: ReadonlyArray<IgnoreLayer>, path: string): Promise<void> => {
  const absolute = join(context.worktree, path);
  // A tracked directory path is a gitlink (a submodule): its content belongs to another repository.
  if (context.tracked.has(path) || isIgnored(context, upper, path, true)) {
    return;
  }
  if ((await context.fs.lstat(join(absolute, '.git'))) !== undefined) {
    if (context.linkedWorktrees.has(await canonical(context.fs, absolute))) {
      return;
    }
    throw new UntrackedScopeRefusalError(
      'embedded_repository',
      path,
      `untracked directory ${JSON.stringify(path)} holds another Git repository that is not a linked worktree of this one: add it to .gitignore, move it outside this repository, or register it as a linked worktree`,
    );
  }
  await walk(context, upper, path);
};

const visit = async (context: WalkContext, upper: ReadonlyArray<IgnoreLayer>, path: string): Promise<void> => {
  const stat = await context.fs.lstat(join(context.worktree, path));
  if (stat === undefined) {
    return;
  }
  if (stat.kind === 'directory') {
    await visitDirectory(context, upper, path);
    return;
  }
  if (!(context.tracked.has(path) || isIgnored(context, upper, path, false))) {
    context.found.push(path);
  }
};

const walk = async (context: WalkContext, parent: ReadonlyArray<IgnoreLayer>, directory: string): Promise<void> => {
  const absolute = directory === '' ? context.worktree : join(context.worktree, directory);
  const own = await readLayer(context.fs, join(absolute, '.gitignore'), directory);
  const upper = own === undefined ? parent : [own, ...parent];
  const names = (await unlessAccess(context.fs.readdir(absolute), [])).sort(compareBytes);
  for (const name of names) {
    if (name !== '.git') {
      await visit(context, upper, directory === '' ? name : `${directory}/${name}`);
    }
  }
};

// The inventory `git ls-files --others --exclude-standard` gives, built over the injected file system so it works
// on a mirror and without the git binary. Symlinks are listed as files; ignored directories are never entered.
export const discoverUntracked = async (request: DiscoverUntrackedRequest): Promise<Array<string>> => {
  const { fs, worktree, commonDir, trackedPaths, globalExcludeFiles = [] } = request;
  const sources = [join(commonDir, 'info', 'exclude'), ...globalExcludeFiles];
  const lower = (await Promise.all(sources.map((file) => readLayer(fs, file, '')))).filter(isDefined);
  const context: WalkContext = {
    fs,
    worktree,
    tracked: trackedPaths,
    lower,
    linkedWorktrees: await registeredWorktrees(fs, commonDir),
    found: [],
  };
  await walk(context, [], '');
  return canonicalUntrackedPaths(context.found);
};
