import { randomBytes } from 'node:crypto';
import { constants } from 'node:fs';
import { chmod, mkdir, open, rename, unlink } from 'node:fs/promises';
import { dirname } from 'node:path';

import type {
  CredentialSaveOutcome,
  ReviewerCredentialStore,
} from '#reviewer-backend/application/ports/reviewer-credential-store.port.ts';
import { normalizeReviewerApiKey } from '#reviewer-backend/domain/reviewer-api-key/normalize-reviewer-api-key.ts';

const OWNER_ONLY_FILE = 0o600;
const OWNER_ONLY_DIRECTORY = 0o700;
const GROUP_AND_OTHERS = 0o077;

const failed = (reason: 'keychain_unavailable' | 'secret_not_storable'): CredentialSaveOutcome => ({
  kind: 'failed',
  reason,
});

const STAGING_SUFFIX_BYTES = 6;

// Fallback where there is no keychain (Linux without a secret service): a file only its owner can read, the way `gh`
// keeps its token. The key goes to a fresh private staging file (exclusive create, so a planted file or symlink at that
// name is never followed) and is renamed into place, so it is never visible with wider permissions and a failure never
// leaves it behind. The read opens the file without following a symlink and checks the descriptor: owned by the
// current user and closed to group and others. No outcome or error carries the secret.
export const createFileCredentialStore = ({ path }: { readonly path: string }): ReviewerCredentialStore => ({
  apiKey: async () => {
    try {
      const handle = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
      try {
        const info = await handle.stat();
        const foreign = typeof process.getuid === 'function' && info.uid !== process.getuid();
        if (foreign || !info.isFile() || (info.mode & GROUP_AND_OTHERS) !== 0) {
          return undefined;
        }
        return normalizeReviewerApiKey(await handle.readFile('utf8'));
      } finally {
        await handle.close();
      }
    } catch {
      return undefined;
    }
  },
  save: async (secret) => {
    const key = normalizeReviewerApiKey(secret);
    if (key === undefined || key !== secret) {
      return failed('secret_not_storable');
    }
    const staging = `${path}.${randomBytes(STAGING_SUFFIX_BYTES).toString('hex')}.tmp`;
    try {
      await mkdir(dirname(path), { recursive: true, mode: OWNER_ONLY_DIRECTORY });
      await chmod(dirname(path), OWNER_ONLY_DIRECTORY);
      const handle = await open(staging, 'wx', OWNER_ONLY_FILE);
      try {
        await handle.writeFile(key);
      } finally {
        await handle.close();
      }
      await rename(staging, path);
      return { kind: 'saved' };
    } catch {
      await unlink(staging).catch(() => undefined);
      return failed('keychain_unavailable');
    }
  },
});
