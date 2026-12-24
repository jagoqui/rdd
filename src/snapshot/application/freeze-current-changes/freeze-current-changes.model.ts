import type { Projection, TargetKind } from '#snapshot/domain/identity/snapshot-components.model.ts';

export interface FreezeRequest {
  readonly worktree: string;
  readonly namespace?: string;
  readonly globalConfigPaths?: ReadonlyArray<string>;
  readonly concurrency?: number;
  readonly projection?: Projection;
  // Untracked files the caller declared as part of the candidate; never read for the staged projection.
  readonly intendedUntracked?: ReadonlyArray<string>;
}

export interface FreezeStats {
  readonly entries: number;
  readonly rehashed: number;
  readonly objectsWritten: number;
}

export interface FreezeResult {
  readonly kind: TargetKind;
  readonly projection?: 'staged';
  readonly baseTree: string;
  readonly candidateTree: string;
  readonly paths: ReadonlyArray<string>;
  readonly pathsDigest: string;
  readonly identity: string;
  readonly stats: FreezeStats;
}
