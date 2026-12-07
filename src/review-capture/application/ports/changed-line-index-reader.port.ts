import type { CandidateTarget } from '#review-capture/domain/candidate-target/candidate-target.model.ts';
import type { ChangedLineIndex } from '#review-capture/domain/changed-line/changed-line.model.ts';

export interface ChangedLineIndexReader {
  readonly read: (target: CandidateTarget) => Promise<ChangedLineIndex>;
}
