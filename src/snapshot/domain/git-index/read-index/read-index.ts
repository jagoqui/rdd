import { INDEX_HEADER_BYTES, INDEX_SIGNATURE } from '#snapshot/domain/git-index/git-index.constants.ts';
import type { GitIndex, IndexEntry, IndexVersion } from '#snapshot/domain/git-index/git-index.model.ts';
import { readIndexEntry } from '#snapshot/domain/git-index/read-index-entry/read-index-entry.ts';
import { readIndexExtensions } from '#snapshot/domain/git-index/read-index-extensions/read-index-extensions.ts';
import { OID_BYTES } from '#snapshot/domain/git-object/git-object.constants.ts';
import { RepositoryFeatureUnsupportedError } from '#snapshot/domain/refusal/repository-feature-unsupported-error/repository-feature-unsupported.error.ts';

const isIndexVersion = (version: number): version is IndexVersion => version === 2 || version === 3 || version === 4;

// git index-format (https://git-scm.com/docs/index-format): header, entries, extensions, trailing checksum.
export const readIndex = (data: Uint8Array): GitIndex => {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  if (data.byteLength < INDEX_HEADER_BYTES + OID_BYTES || view.getUint32(0) !== INDEX_SIGNATURE) {
    throw new Error('not a git index (missing DIRC signature)');
  }
  const version = view.getUint32(4);
  if (!isIndexVersion(version)) {
    throw new RepositoryFeatureUnsupportedError('index-version', { detail: String(version) });
  }
  const cursor = { data, view, version, end: data.byteLength - OID_BYTES };
  const entries: Array<IndexEntry> = [];
  let offset = INDEX_HEADER_BYTES;
  let previousPath: Uint8Array = new Uint8Array(0);
  for (let count = view.getUint32(8); count > 0; count -= 1) {
    const read = readIndexEntry(cursor, offset, previousPath);
    entries.push(read.entry);
    offset = read.path.next;
    previousPath = read.path.bytes;
  }
  return { version, entries, ignoredExtensions: readIndexExtensions(cursor, offset) };
};
