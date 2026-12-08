export interface GitCommandOptions {
  readonly env?: Readonly<Record<string, string>>;
  readonly input?: string;
}

export interface GitSandbox {
  readonly makeTempDir: (label?: string) => string;
  readonly git: (cwd: string, args: ReadonlyArray<string>, options?: GitCommandOptions) => string;
  readonly initRepo: (dir: string, config?: Readonly<Record<string, string>>) => string;
  readonly commitAll: (dir: string, message?: string) => void;
  readonly gitPath: (worktree: string, name: string) => string;
  readonly gitCommonDir: (worktree: string) => string;
  readonly cleanup: () => void;
}
