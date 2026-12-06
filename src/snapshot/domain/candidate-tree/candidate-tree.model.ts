export interface CandidateEntry {
  readonly path: string;
  readonly mode: number;
  readonly oid: string;
  readonly skipWorktree: boolean;
}

export interface PendingObject {
  readonly oid: string;
  readonly content: Uint8Array;
}

export interface BuiltTree {
  readonly oid: string;
  readonly trees: ReadonlyMap<string, Uint8Array>;
}

export interface NestedTreePair {
  readonly baseOid: string | undefined;
  readonly candidateOid: string | undefined;
  readonly prefix: string;
}

export interface TreeComparison {
  readonly changedLeaves: ReadonlyArray<string>;
  readonly nestedPairs: ReadonlyArray<NestedTreePair>;
}
