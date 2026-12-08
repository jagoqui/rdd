import { createHash } from 'node:crypto';

import { frameObject } from '#snapshot/domain/git-object/frame-object/frame-object.ts';
import type { ObjectType } from '#snapshot/domain/git-object/git-object.model.ts';

export const hashObject = (type: ObjectType, content: Uint8Array): string =>
  createHash('sha1').update(frameObject(type, content)).digest('hex');
