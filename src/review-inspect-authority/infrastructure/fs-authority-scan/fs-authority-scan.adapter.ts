import { join } from 'node:path';

import type { ScannedEntry, ScannedState } from '#review-inspect-authority/application/ports/authority-scan.port.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

const RECORD_FILE = 'review-state.json';
const LOCK_FILE = 'LOCK';

type IsIntact = (bytes: Uint8Array) => boolean;

const stateOf = async (fs: RepositoryFs, directory: string, isIntact: IsIntact): Promise<ScannedState> => {
  try {
    const bytes = await fs.readFileIfExists(join(directory, RECORD_FILE));
    if (bytes === undefined) {
      return 'missing';
    }
    return isIntact(bytes) ? 'loaded' : 'malformed';
  } catch {
    return 'unreadable';
  }
};

const classify = async (
  fs: RepositoryFs,
  versionDir: string,
  name: string,
  isIntact: IsIntact,
): Promise<ScannedEntry | undefined> => {
  const stat = await fs.lstat(join(versionDir, name));
  if (stat === undefined) {
    return undefined;
  }
  if (stat.kind !== 'directory') {
    return name === LOCK_FILE ? undefined : { name, state: 'foreign' };
  }
  return { name, state: await stateOf(fs, join(versionDir, name), isIntact) };
};

// Walks the v2 authority root without a lock and without a write: each entry is read once and classified, never repaired.
// `isIntact` is the record decoder, injected by the composition root because a capability never imports another's domain.
export const scanAuthorityRoot = async (
  fs: RepositoryFs,
  reviewTransactionsDir: string,
  isIntact: IsIntact,
): Promise<ReadonlyArray<ScannedEntry>> => {
  const versionDir = join(reviewTransactionsDir, 'v2');
  if ((await fs.lstat(versionDir)) === undefined) {
    return [];
  }
  const names = await fs.readdir(versionDir);
  const entries = await Promise.all(names.map((name) => classify(fs, versionDir, name, isIntact)));
  return entries.filter((entry) => entry !== undefined);
};
