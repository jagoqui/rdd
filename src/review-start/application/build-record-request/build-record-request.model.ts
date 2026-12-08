import type { StartAssessment } from '#review-start/application/ports/start-assessor.port.ts';
import type { LensChoice } from '#review-start/application/prepare-candidate/prepare-candidate.model.ts';
import type { StartReviewerBackend } from '#review-start/domain/start-result/start-record.model.ts';

export type RecordClosure =
  | { readonly status: 'reviewing'; readonly consentChannel: 'relay' | 'elicitation' }
  | { readonly status: 'approved'; readonly consentChannel: 'none'; readonly acknowledgementToken: string };

export interface RecordRequestInput {
  readonly worktree: string;
  readonly lineage: string;
  readonly assessment: StartAssessment;
  readonly choice: LensChoice;
  readonly closure: RecordClosure;
  readonly agent?: string;
  readonly reviewer?: StartReviewerBackend;
}
