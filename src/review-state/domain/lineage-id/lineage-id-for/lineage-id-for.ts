import { createHash } from 'node:crypto';

import {
  LINEAGE_DIGEST_LENGTH,
  LINEAGE_HASH_DOMAIN,
  LINEAGE_PREFIX,
} from '#review-state/domain/lineage-id/lineage-id.constants.ts';

export const lineageIdFor = (input: { readonly worktree: string; readonly targetIdentity: string }): string => {
  const payload = JSON.stringify({ worktreeIdentity: input.worktree, targetIdentity: input.targetIdentity.trim() });
  const digest = createHash('sha256').update(`${LINEAGE_HASH_DOMAIN}\0${payload}`).digest('hex');
  return `${LINEAGE_PREFIX}${digest.slice(0, LINEAGE_DIGEST_LENGTH)}`;
};
