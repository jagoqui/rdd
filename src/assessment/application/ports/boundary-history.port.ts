export interface TreeRange {
  readonly baseTree: string;
  readonly candidateTree: string;
  readonly paths: ReadonlyArray<string>;
}

export interface BoundaryHistory {
  // Trees of HEAD's first-parent ancestors, newest first (HEAD itself excluded), at most `limit`.
  readonly ancestorTrees: (limit: number) => Promise<ReadonlyArray<string>>;
  // Whether the base-diff range between two trees was acknowledged (its identity has a terminal consumption fact).
  readonly isRangeConsumed: (range: TreeRange) => Promise<boolean>;
}
