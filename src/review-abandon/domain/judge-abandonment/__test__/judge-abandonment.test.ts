import { createAbandonableAuthority } from '#review-abandon/domain/abandonable-authority/abandonable-authority.mock.ts';
import { judgeAbandonment } from '#review-abandon/domain/judge-abandonment/judge-abandonment.ts';
import { renderAbandonBinding } from '#review-abandon/domain/render-abandon-binding/render-abandon-binding.ts';

const authority = createAbandonableAuthority();
const request = {
  lineage: authority.state.lineage,
  expectedRevision: authority.revision,
  reason: 'retired_schema',
  actor: 'maintainer',
  maintainerAuthorization: '',
} as const;
const binding = renderAbandonBinding(authority, request);

describe('judgeAbandonment', () => {
  it('accepts the exact binding', () => {
    expect(judgeAbandonment(authority, { ...request, maintainerAuthorization: binding })).toBeUndefined();
  });

  it.each([
    ['a missing authorization', ''],
    ['another binding', binding.replace('retired_schema', 'operator_disposition')],
    ['a binding with a trailing newline', `${binding}\n`],
    ['a binding of the same length that differs', `${binding.slice(0, -1)}x`],
  ])('refuses %s and discloses the expected binding', (_name, maintainerAuthorization) => {
    expect(judgeAbandonment(authority, { ...request, maintainerAuthorization })).toEqual({ binding });
  });
});
