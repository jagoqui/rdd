export interface IgnoreRule {
  readonly matcher: RegExp;
  readonly negated: boolean;
  readonly directoryOnly: boolean;
  // A pattern with a slash (other than a trailing one) is relative to the directory of its file; the rest match any basename.
  readonly basenameOnly: boolean;
}

// One source of ignore rules: a `.gitignore` (with its directory), `info/exclude` or the global excludes file (base `''`).
export interface IgnoreLayer {
  readonly base: string;
  readonly rules: ReadonlyArray<IgnoreRule>;
}

export type IgnoreDecision = 'ignored' | 'included';

export type UntrackedRefusalReason = 'embedded_repository' | 'path_not_canonical';
