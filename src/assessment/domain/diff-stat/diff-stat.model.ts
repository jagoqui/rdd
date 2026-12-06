// One changed path of a candidate, base tree to candidate tree, renames not detected (one entry per path).
// A mode is the git file mode as a number (for example 0o100644); undefined means the side has no such file.
export interface DiffStat {
  readonly path: string;
  readonly additions: number;
  readonly deletions: number;
  readonly binary: boolean;
  readonly generated: boolean;
  readonly modeOnly: boolean;
  readonly oldMode: number | undefined;
  readonly newMode: number | undefined;
}
