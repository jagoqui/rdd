// Repository layout discovery without the git binary: `.git` directory or
// `gitdir:` file (linked worktrees and submodules), then `commondir`.
import { isAbsolute, join, resolve } from 'node:path';

import type { RepositoryFs } from '../ports/repository-fs.ts';
import { layeredConfig, parseConfig, type GitConfig } from './config.ts';
import { RepositoryFeatureUnsupportedError, RepositoryLayoutError } from './errors.ts';

export interface RepositoryLayout {
  worktree: string;
  /** Per-worktree git directory: HEAD, index, per-worktree refs. */
  gitDir: string;
  /** Shared git directory: objects, refs, config. */
  commonDir: string;
  config: GitConfig;
}

const decoder = new TextDecoder();

async function readText(fs: RepositoryFs, path: string): Promise<string | undefined> {
  const bytes = await fs.readFileIfExists(path);
  return bytes === undefined ? undefined : decoder.decode(bytes);
}

/** Resolves the git directory that `<worktree>/.git` points to, if any. */
export async function resolveGitDir(fs: RepositoryFs, worktree: string): Promise<string | undefined> {
  const dotGit = join(worktree, '.git');
  const stat = await fs.lstat(dotGit);
  if (stat === undefined) {
    return undefined;
  }
  if (stat.kind === 'directory') {
    return dotGit;
  }
  if (stat.kind !== 'file') {
    return undefined;
  }
  const text = (await readText(fs, dotGit)) ?? '';
  const match = /^gitdir:\s*(.+?)\s*$/m.exec(text);
  if (!match) {
    throw new RepositoryLayoutError(`${dotGit} is not a valid gitdir file`);
  }
  const target = match[1]!;
  return isAbsolute(target) ? target : resolve(worktree, target);
}

export async function resolveCommonDir(fs: RepositoryFs, gitDir: string): Promise<string> {
  const text = await readText(fs, join(gitDir, 'commondir'));
  if (text === undefined) {
    return gitDir;
  }
  const target = text.trim();
  return isAbsolute(target) ? target : resolve(gitDir, target);
}

export async function discoverRepository(
  fs: RepositoryFs,
  worktree: string,
  options: { globalConfigPaths?: readonly string[] } = {},
): Promise<RepositoryLayout> {
  const root = resolve(worktree);
  const gitDir = await resolveGitDir(fs, root);
  if (gitDir === undefined) {
    throw new RepositoryLayoutError(`${root} is not the root of a git worktree`);
  }
  const commonDir = await resolveCommonDir(fs, gitDir);

  const layers: Map<string, string>[] = [];
  for (const path of options.globalConfigPaths ?? []) {
    const text = await readText(fs, path);
    if (text !== undefined) {
      layers.push(parseConfig(text));
    }
  }
  const local = parseConfig((await readText(fs, join(commonDir, 'config'))) ?? '');
  layers.push(local);
  if (layeredConfig([local]).getBool('extensions', 'worktreeConfig', false)) {
    layers.push(parseConfig((await readText(fs, join(gitDir, 'config.worktree'))) ?? ''));
  }
  const config = layeredConfig(layers);

  const objectFormat = config.get('extensions', 'objectFormat')?.toLowerCase() ?? 'sha1';
  if (objectFormat !== 'sha1') {
    throw new RepositoryFeatureUnsupportedError('object-format', { detail: objectFormat });
  }
  return { worktree: root, gitDir, commonDir, config };
}
