import type { ConsentPrompt } from '#review-start/application/ports/consent-composer.port.ts';
import type { CandidateRequest } from '#review-start/application/prepare-candidate/prepare-candidate.model.ts';
import type { StartResultWire } from '#review-start/domain/start-result/start-result.model.ts';

export type ConsentAnswer = 'granted' | 'declined';

export interface StartReviewRequest extends CandidateRequest {
  readonly consent?: ConsentAnswer;
  // Set only by the server's own composition, never by a command flag: who answered the consent prompt.
  readonly consentChannel?: 'relay' | 'elicitation';
}

export type StartReviewResult = StartResultWire | ConsentPrompt;
