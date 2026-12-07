import { ACKNOWLEDGEMENT_TOKEN } from '#review-acknowledge/domain/acknowledge-request/acknowledge-request.constants.ts';
import type { AcknowledgeRequest } from '#review-acknowledge/domain/acknowledge-request/acknowledge-request.model.ts';
import type { ApprovedAuthorityState } from '#review-acknowledge/domain/approved-authority/approved-authority.model.ts';
import type { AcknowledgementRefusal } from '#review-acknowledge/domain/judge-acknowledgement/judge-acknowledgement.model.ts';
import { sameToken } from '#review-acknowledge/domain/same-token/same-token.ts';

export const judgeAcknowledgement = (
  state: ApprovedAuthorityState,
  { target, token }: AcknowledgeRequest,
): AcknowledgementRefusal | undefined => {
  if (state.status !== 'approved') {
    return 'state_not_approved';
  }
  if (state.target.identity !== target) {
    return 'target_mismatch';
  }
  if (state.acknowledgementToken === undefined || !ACKNOWLEDGEMENT_TOKEN.test(state.acknowledgementToken)) {
    return 'acknowledgement_missing';
  }
  return sameToken(state.acknowledgementToken, token) ? undefined : 'token_mismatch';
};
