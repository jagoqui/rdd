import { concatBytes } from '#snapshot/domain/bytes/concat-bytes/concat-bytes.ts';
import type { ObjectType } from '#snapshot/domain/git-object/git-object.model.ts';

const encoder = new TextEncoder();

export const frameObject = (type: ObjectType, content: Uint8Array): Uint8Array =>
  concatBytes([encoder.encode(`${type} ${content.byteLength}\0`), content]);
