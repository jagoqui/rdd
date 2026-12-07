import { createHash } from 'node:crypto';

import { RESULT_HASH_DOMAIN } from '#review-capture/domain/lens-result/lens-result.constants.ts';

export const computeResultHash = (canonicalJson: string): string =>
  `sha256:${createHash('sha256').update(`${RESULT_HASH_DOMAIN}\0${canonicalJson}`).digest('hex')}`;
