import type { IndexVersion } from '#snapshot/domain/git-index/git-index.model.ts';

export interface IndexEntrySpec {
  readonly path: string;
  readonly oid?: string;
  readonly mode?: number;
  readonly stage?: number;
  readonly assumeValid?: boolean;
  readonly skipWorktree?: boolean;
  readonly intentToAdd?: boolean;
  readonly mtimeSec?: number;
}

export interface IndexExtensionSpec {
  readonly signature: string;
  readonly payload?: Uint8Array;
}

export interface IndexBytesSpec {
  readonly version: IndexVersion;
  readonly entries: ReadonlyArray<IndexEntrySpec>;
  readonly extensions?: ReadonlyArray<IndexExtensionSpec>;
}
