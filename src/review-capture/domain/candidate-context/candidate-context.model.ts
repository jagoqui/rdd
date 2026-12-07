import type { MANIFEST_STATUSES } from '#review-capture/domain/candidate-context/candidate-context.constants.ts';

export type ManifestStatus = (typeof MANIFEST_STATUSES)[number];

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
