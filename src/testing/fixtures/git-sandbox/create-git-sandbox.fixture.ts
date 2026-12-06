import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { isAbsolute, join } from 'node:path';

import type { GitCommandOptions, GitSandbox } from '#testing/fixtures/git-sandbox/git-sandbox.model.ts';

const MAX_OUTPUT_BYTES = 256 * 1024 * 1024;

const { PATH: inheritedPath = '' } = process.env;

const isolatedEnv = (home: string, extra: Readonly<Record<string, string>> = {}): NodeJS.ProcessEnv => ({
  PATH: inheritedPath,
  HOME: home,
  XDG_CONFIG_HOME: join(home, '.config'),
  GIT_CONFIG_NOSYSTEM: '1',
  GIT_CONFIG_GLOBAL: join(home, '.gitconfig'),
  GIT_AUTHOR_NAME: 'Fixture',
  GIT_AUTHOR_EMAIL: 'fixture@example.invalid',
  GIT_COMMITTER_NAME: 'Fixture',
  GIT_COMMITTER_EMAIL: 'fixture@example.invalid',
  GIT_ADVICE: '0',
  ...extra,
});

// The git binary is a test oracle only: production code under src/ never spawns it (PRD Q05).
export const createGitSandbox = (): GitSandbox => {
  const scratchRoots: Array<string> = [];
  const makeTempDir = (label = 'rdd-test-'): string => {
    const dir = mkdtempSync(join(tmpdir(), label));
    scratchRoots.push(dir);
    return dir;
  };
  const home = makeTempDir('rdd-test-home-');
  writeFileSync(join(home, '.gitconfig'), '');
  const git = (cwd: string, args: ReadonlyArray<string>, options: GitCommandOptions = {}): string =>
    execFileSync('git', args, {
      cwd,
      env: isolatedEnv(home, options.env),
      input: options.input,
      stdio: ['pipe', 'pipe', 'pipe'],
      maxBuffer: MAX_OUTPUT_BYTES,
    }).toString('utf8');
  const absoluteFrom = (worktree: string, raw: string): string => (isAbsolute(raw) ? raw : join(worktree, raw));
  return {
    makeTempDir,
    git,
    initRepo: (dir, config = {}) => {
      mkdirSync(dir, { recursive: true });
      git(dir, ['init', '-q', '-b', 'main']);
      for (const [key, value] of Object.entries(config)) {
        git(dir, ['config', key, value]);
      }
      return dir;
    },
    commitAll: (dir, message = 'commit') => {
      git(dir, ['add', '-A']);
      git(dir, ['commit', '-q', '--allow-empty', '-m', message]);
    },
    gitPath: (worktree, name) => absoluteFrom(worktree, git(worktree, ['rev-parse', '--git-path', name]).trim()),
    gitCommonDir: (worktree) => absoluteFrom(worktree, git(worktree, ['rev-parse', '--git-common-dir']).trim()),
    cleanup: () => {
      for (const dir of scratchRoots.splice(0)) {
        rmSync(dir, { recursive: true, force: true });
      }
    },
  };
};
