import type { Rejection, RejectionReason } from '#review-capture/domain/admission/admission.model.ts';

export const reject = (reason: RejectionReason, detail?: string): Rejection => ({
  kind: 'rejected',
  reason,
  ...(detail === undefined ? {} : { detail }),
});
