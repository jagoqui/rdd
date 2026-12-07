import { createHash } from 'node:crypto';

import { FIX_DELTA_HASH_DOMAIN } from '#review-capture/domain/correction/correction.constants.ts';
import type { FixDeltaInput } from '#review-capture/domain/correction/correction.model.ts';

const NUL = '\0';

export const fixDeltaHash = ({ identity, paths, fixFindingIds }: FixDeltaInput): string => {
  const hash = createHash('sha256').update(`${FIX_DELTA_HASH_DOMAIN}${NUL}`);
  for (const value of [identity, String(paths.length), ...paths, ...fixFindingIds]) {
    const bytes = Buffer.from(value, 'utf8');
    hash.update(`${bytes.length}${NUL}`).update(bytes).update(NUL);
  }
  return `sha256:${hash.digest('hex')}`;
};
