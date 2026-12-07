import type { RejectionReason } from '#review-capture/domain/admission/admission.model.ts';
import type { RoleRejection } from '#review-capture/domain/role-prompt/role-prompt.model.ts';

export const rejectRole = (reason: RejectionReason, detail: string): RoleRejection => ({
  kind: 'rejected',
  reason,
  detail,
});
