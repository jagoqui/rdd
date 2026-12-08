import { createHash } from 'node:crypto';

import { canonicalJson } from '#review-state/domain/review-state/canonical-json/canonical-json.ts';
import { CAPTURE_PHASE_HASH_DOMAIN } from '#review-state/domain/review-state/review-state.constants.ts';
import type { ReviewState } from '#review-state/domain/review-state/review-state.model.ts';

export const computeCapturePhaseRevision = ({ lineage, target, status, capture }: ReviewState): string =>
  `sha256:${createHash('sha256')
    .update(
      `${CAPTURE_PHASE_HASH_DOMAIN}\0${canonicalJson({
        lineage,
        targetIdentity: target.identity,
        status,
        phaseEpoch: capture?.phaseEpoch ?? 0,
      })}`,
    )
    .digest('hex')}`;
