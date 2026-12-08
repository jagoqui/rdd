import type { AbandonRequest } from '#review-abandon/domain/abandon-request/abandon-request.model.ts';
import type { AbandonableAuthority } from '#review-abandon/domain/abandonable-authority/abandonable-authority.model.ts';
import type { AuthorizationRefusal } from '#review-abandon/domain/judge-abandonment/judge-abandonment.model.ts';
import { renderAbandonBinding } from '#review-abandon/domain/render-abandon-binding/render-abandon-binding.ts';
import { sameToken } from '#review-abandon/domain/same-token/same-token.ts';

export const judgeAbandonment = (
  authority: AbandonableAuthority,
  request: AbandonRequest,
): AuthorizationRefusal | undefined => {
  const binding = renderAbandonBinding(authority, request);
  return sameToken(binding, request.maintainerAuthorization) ? undefined : { binding };
};
