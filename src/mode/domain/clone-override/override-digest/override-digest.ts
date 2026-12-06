import { createHash } from 'node:crypto';

import { OVERRIDE_DIGEST_DOMAIN } from '#mode/domain/clone-override/clone-override.constants.ts';
import type { UnsignedOverrideRecord } from '#mode/domain/clone-override/clone-override.model.ts';
import { serializeOverrideRecord } from '#mode/domain/clone-override/serialize-override-record/serialize-override-record.ts';

export const overrideDigest = (record: UnsignedOverrideRecord): string => {
  const hash = createHash('sha256')
    .update(OVERRIDE_DIGEST_DOMAIN)
    .update('\0')
    .update(serializeOverrideRecord({ ...record, revision: '' }));
  return `sha256:${hash.digest('hex')}`;
};
