import type { TargetKind } from '#snapshot/domain/identity/snapshot-components.model.ts';

export interface FreezeRequest {
  readonly worktree: string;
  readonly namespace?: string;
  readonly globalConfigPaths?: ReadonlyArray<string>;
  readonly concurrency?: number;
}

export interface FreezeStats {
  readonly entries: number;
  readonly rehashed: number;
  readonly objectsWritten: number;
}

export interface FreezeResult {
  readonly kind: TargetKind;
  readonly baseTree: string;
  readonly candidateTree: string;
  readonly paths: ReadonlyArray<string>;
  readonly pathsDigest: string;
  readonly identity: string;
  readonly stats: FreezeStats;
}
