import type { IndexBytesSpec, IndexEntrySpec } from '#testing/fixtures/git-index-bytes/git-index-bytes.model.ts';

const encoder = new TextEncoder();

const u32 = (value: number): Array<number> => [
  (value >>> 24) & 0xff,
  (value >>> 16) & 0xff,
  (value >>> 8) & 0xff,
  value & 0xff,
];

const u16 = (value: number): Array<number> => [(value >>> 8) & 0xff, value & 0xff];

const varint = (value: number): Array<number> => {
  const bytes = [value & 0x7f];
  let rest = value >>> 7;
  while (rest > 0) {
    rest -= 1;
    bytes.unshift(0x80 | (rest & 0x7f));
    rest >>>= 7;
  }
  return bytes;
};

const commonPrefix = (left: Uint8Array, right: Uint8Array): number => {
  let length = 0;
  while (length < left.length && length < right.length && left[length] === right[length]) {
    length += 1;
  }
  return length;
};

const entryFlags = (entry: IndexEntrySpec, pathLength: number, extended: boolean): number =>
  (entry.assumeValid ? 0x8000 : 0) | (extended ? 0x4000 : 0) | ((entry.stage ?? 0) << 12) | Math.min(pathLength, 0xfff);

const encodeEntry = (spec: IndexBytesSpec, entry: IndexEntrySpec, previous: Uint8Array): Array<number> => {
  const path = encoder.encode(entry.path);
  const extended = entry.skipWorktree === true || entry.intentToAdd === true;
  const stat = [1, 2, entry.mtimeSec ?? 3, 4, 5, 6, entry.mode ?? 0o100644, 7, 8, 9].flatMap(u32);
  const oid = Buffer.from(entry.oid ?? 'ab'.repeat(20), 'hex');
  const head = [...stat, ...oid, ...u16(entryFlags(entry, path.length, extended))];
  if (extended) {
    head.push(...u16((entry.skipWorktree ? 0x4000 : 0) | (entry.intentToAdd ? 0x2000 : 0)));
  }
  if (spec.version === 4) {
    const keep = commonPrefix(previous, path);
    return [...head, ...varint(previous.length - keep), ...path.subarray(keep), 0];
  }
  const length = head.length + path.length;
  return [...head, ...path, ...new Array<number>(((length + 8) & ~7) - length).fill(0)];
};

export const buildIndexBytes = (spec: IndexBytesSpec): Uint8Array => {
  const bytes = [...encoder.encode('DIRC'), ...u32(spec.version), ...u32(spec.entries.length)];
  let previous = new Uint8Array();
  for (const entry of spec.entries) {
    bytes.push(...encodeEntry(spec, entry, previous));
    previous = encoder.encode(entry.path);
  }
  for (const extension of spec.extensions ?? []) {
    const payload = extension.payload ?? new Uint8Array();
    bytes.push(...encoder.encode(extension.signature), ...u32(payload.length), ...payload);
  }
  return new Uint8Array([...bytes, ...new Array<number>(20).fill(0)]);
};
