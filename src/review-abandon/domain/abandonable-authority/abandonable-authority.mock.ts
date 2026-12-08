import type { AbandonableAuthority } from '#review-abandon/domain/abandonable-authority/abandonable-authority.model.ts';

export const ABANDONABLE_REVISION = `sha256:${'b'.repeat(64)}`;

export const createAbandonableAuthority = (
  overrides: Partial<AbandonableAuthority['state']> = {},
  revision = ABANDONABLE_REVISION,
): AbandonableAuthority => ({
  revision,
  state: {
    lineage: 'review-0123456789abcdef',
    status: 'reviewing',
    target: { identity: `sha256:${'c'.repeat(64)}` },
    ...overrides,
  },
});
