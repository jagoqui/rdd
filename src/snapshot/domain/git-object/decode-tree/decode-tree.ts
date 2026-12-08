import { bytesToHex } from '#snapshot/domain/bytes/bytes-to-hex/bytes-to-hex.ts';
import { OID_BYTES } from '#snapshot/domain/git-object/git-object.constants.ts';
import type { TreeEntry } from '#snapshot/domain/git-object/git-object.model.ts';

const SPACE = 0x20;
const decoder = new TextDecoder();

export const decodeTree = (content: Uint8Array): Array<TreeEntry> => {
  const entries: Array<TreeEntry> = [];
  let offset = 0;
  while (offset < content.byteLength) {
    const space = content.indexOf(SPACE, offset);
    const nul = content.indexOf(0, space);
    if (space < 0 || nul < 0 || nul + 1 + OID_BYTES > content.byteLength) {
      throw new Error('corrupt tree object');
    }
    entries.push({
      mode: Number.parseInt(decoder.decode(content.subarray(offset, space)), 8),
      name: decoder.decode(content.subarray(space + 1, nul)),
      oid: bytesToHex(content.subarray(nul + 1, nul + 1 + OID_BYTES)),
    });
    offset = nul + 1 + OID_BYTES;
  }
  return entries;
};
