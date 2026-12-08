export interface AllowedGroup {
  readonly fixtures: ReadonlyArray<string>;
  readonly reason: string;
  readonly differences: ReadonlyArray<string>;
}

export interface AllowedTable {
  readonly groups: ReadonlyArray<AllowedGroup>;
}

export interface Verdict {
  readonly unlisted: ReadonlyArray<string>;
  readonly stale: ReadonlyArray<string>;
}
