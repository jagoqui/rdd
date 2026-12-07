import type {
  MANIFEST_STATUSES,
  TREE_ENTRY_KINDS,
} from '#review-capture/domain/candidate-context/candidate-context.constants.ts';
import type { CandidateTarget } from '#review-capture/domain/candidate-target/candidate-target.model.ts';
import type { ContextLimits } from '#review-capture/domain/context-limits/context-limits.model.ts';
import type { FileChange } from '#review-capture/domain/patch/patch.model.ts';

export type ManifestStatus = (typeof MANIFEST_STATUSES)[number];

export type TreeEntryKind = (typeof TREE_ENTRY_KINDS)[number];

export interface ManifestEntry {
  readonly path: string;
  readonly oldPath?: string;
  readonly status: ManifestStatus;
  readonly binary: boolean;
  readonly generated: boolean;
  readonly additions: number;
  readonly deletions: number;
}

export interface CandidateContext {
  readonly subjectHash: string;
  readonly manifest: ReadonlyArray<ManifestEntry>;
  readonly nameStatus: string;
  readonly numstat: string;
  readonly patch: string;
  readonly omittedPaths: ReadonlyArray<string>;
  readonly promptBytes: number;
}

export type EvidenceSource = Omit<CandidateContext, 'promptBytes' | 'subjectHash'>;

export interface TreeEntry {
  readonly path: string;
  readonly mode: string;
  readonly kind: TreeEntryKind;
  readonly id: string;
}

export interface EntryPair {
  readonly path: string;
  readonly before?: TreeEntry;
  readonly after?: TreeEntry;
}

export interface RenameMatch {
  readonly source: TreeEntry;
  readonly target: TreeEntry;
  readonly similarity: number;
}

export type BlobStore = ReadonlyMap<string, Uint8Array>;

export type CandidateContextBuild =
  | { readonly kind: 'ready'; readonly context: CandidateContext }
  | { readonly kind: 'over_budget'; readonly bytes: number };

export interface SubjectInputs {
  readonly target: CandidateTarget;
  readonly manifest: ReadonlyArray<ManifestEntry>;
  readonly rawPatch: string;
}

export type EntryClass = 'regular' | 'symlink' | 'gitlink';

export interface BuildContextInput {
  readonly target: CandidateTarget;
  readonly changes: ReadonlyArray<FileChange>;
  readonly limits: ContextLimits;
}
