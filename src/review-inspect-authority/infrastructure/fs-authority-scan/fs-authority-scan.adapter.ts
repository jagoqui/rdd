import { join } from 'node:path';

import type { ScannedEntry, ScannedState } from '#review-inspect-authority/application/ports/authority-scan.port.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

const RECORD_FILE = 'review-state.json';
const LOCK_FILE = 'LOCK';

type Decode<Record> = (bytes: Uint8Array) => Record | undefined;

interface Classified<Record> {
  readonly state: ScannedState;
  readonly record?: Record;
}

const stateOf = async <Record>(
  fs: RepositoryFs,
  directory: string,
  decode: Decode<Record>,
): Promise<Classified<Record>> => {
  try {
    const bytes = await fs.readFileIfExists(join(directory, RECORD_FILE));
    if (bytes === undefined) {
      return { state: 'missing' };
    }
    const record = decode(bytes);
    return record === undefined ? { state: 'malformed' } : { state: 'loaded', record };
  } catch {
    return { state: 'unreadable' };
  }
};

const classify = async <Record>(
  fs: RepositoryFs,
  versionDir: string,
  name: string,
  decode: Decode<Record>,
): Promise<ScannedEntry<Record> | undefined> => {
  const stat = await fs.lstat(join(versionDir, name));
  if (stat === undefined) {
    return undefined;
  }
  if (stat.kind !== 'directory') {
    return name === LOCK_FILE ? undefined : { name, state: 'foreign' };
  }
  return { name, ...(await stateOf(fs, join(versionDir, name), decode)) };
};

// Walks the v2 authority root without a lock and without a write: each entry is read once and classified, never repaired.
// `decode` is the record decoder, injected by the composition root because a capability never imports another's domain.
export const scanAuthorityRoot = async <Record>(
  fs: RepositoryFs,
  reviewTransactionsDir: string,
  decode: Decode<Record>,
): Promise<ReadonlyArray<ScannedEntry<Record>>> => {
  const versionDir = join(reviewTransactionsDir, 'v2');
  if ((await fs.lstat(versionDir)) === undefined) {
    return [];
  }
  const names = await fs.readdir(versionDir);
  const entries = await Promise.all(names.map((name) => classify(fs, versionDir, name, decode)));
  return entries.filter((entry) => entry !== undefined);
};
