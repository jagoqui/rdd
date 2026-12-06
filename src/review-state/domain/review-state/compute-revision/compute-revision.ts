import { createHash } from 'node:crypto';

import { canonicalJson } from '#review-state/domain/review-state/canonical-json/canonical-json.ts';
import { REVISION_HASH_DOMAIN } from '#review-state/domain/review-state/review-state.constants.ts';
import type { ReviewState } from '#review-state/domain/review-state/review-state.model.ts';

export const computeRevision = (state: ReviewState): string =>
  `sha256:${createHash('sha256')
    .update(`${REVISION_HASH_DOMAIN}\0${canonicalJson(state)}`)
    .digest('hex')}`;
