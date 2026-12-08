import type { StoredObject } from '#snapshot/domain/git-object/git-object.model.ts';
import { isObjectType } from '#snapshot/domain/git-object/is-object-type/is-object-type.ts';

const decoder = new TextDecoder();

export const parseFramedObject = (framed: Uint8Array): StoredObject => {
  const nul = framed.indexOf(0);
  const type = decoder.decode(framed.subarray(0, nul)).split(' ')[0];
  if (!isObjectType(type)) {
    throw new Error(`corrupt loose object header: ${JSON.stringify(type)}`);
  }
  return { type, content: framed.subarray(nul + 1) };
};
