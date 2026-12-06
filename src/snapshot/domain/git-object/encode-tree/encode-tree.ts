import { compareByteArrays } from '#snapshot/domain/bytes/compare-byte-arrays/compare-byte-arrays.ts';
import { concatBytes } from '#snapshot/domain/bytes/concat-bytes/concat-bytes.ts';
import { hexToBytes } from '#snapshot/domain/bytes/hex-to-bytes/hex-to-bytes.ts';
import { MODE_TREE } from '#snapshot/domain/git-object/git-object.constants.ts';
import type { TreeEntry } from '#snapshot/domain/git-object/git-object.model.ts';

const encoder = new TextEncoder();

const sortKey = (entry: TreeEntry): Uint8Array =>
  encoder.encode(entry.mode === MODE_TREE ? `${entry.name}/` : entry.name);

export const encodeTree = (entries: ReadonlyArray<TreeEntry>): Uint8Array => {
  const sorted = [...entries].sort((left, right) => compareByteArrays(sortKey(left), sortKey(right)));
  return concatBytes(
    sorted.flatMap((entry) => [encoder.encode(`${entry.mode.toString(8)} ${entry.name}\0`), hexToBytes(entry.oid)]),
  );
};
