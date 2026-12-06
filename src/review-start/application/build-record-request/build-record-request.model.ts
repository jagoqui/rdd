import type { StartAssessment } from '#review-start/application/ports/start-assessor.port.ts';
import type { LensChoice } from '#review-start/application/prepare-candidate/prepare-candidate.model.ts';

export type RecordClosure =
  | { readonly status: 'reviewing'; readonly consentChannel: 'relay' }
  | { readonly status: 'approved'; readonly consentChannel: 'none'; readonly acknowledgementToken: string };

export interface RecordRequestInput {
  readonly worktree: string;
  readonly lineage: string;
  readonly assessment: StartAssessment;
  readonly choice: LensChoice;
  readonly closure: RecordClosure;
  readonly agent?: string;
}
