import {
  KEYCHAIN_ACCOUNT,
  KEYCHAIN_LABEL,
  KEYCHAIN_SERVICE,
} from '#reviewer-backend/infrastructure/os-keychain-credential-store/os-keychain-credential-store.constants.ts';
import type { KeychainCommands } from '#reviewer-backend/infrastructure/os-keychain-credential-store/os-keychain-credential-store.model.ts';

const QUOTE_OR_BACKSLASH = /["\\]/u;

// libsecret: the secret goes through stdin and never through the argument vector.
const SECRET_TOOL: KeychainCommands = {
  read: { file: 'secret-tool', args: ['lookup', 'service', KEYCHAIN_SERVICE, 'account', KEYCHAIN_ACCOUNT] },
  write: (secret) => ({
    file: 'secret-tool',
    args: ['store', `--label=${KEYCHAIN_LABEL}`, 'service', KEYCHAIN_SERVICE, 'account', KEYCHAIN_ACCOUNT],
    stdin: secret,
  }),
  accepts: () => true,
};

// macOS: `security -i` reads its command from stdin, so the secret stays off the argument vector. Its own quoting is a
// double-quoted word, so a secret holding a quote or a backslash is rejected instead of escaped by guesswork.
const SECURITY: KeychainCommands = {
  read: { file: 'security', args: ['find-generic-password', '-s', KEYCHAIN_SERVICE, '-a', KEYCHAIN_ACCOUNT, '-w'] },
  write: (secret) => ({
    file: 'security',
    args: ['-i'],
    stdin: `add-generic-password -U -s ${KEYCHAIN_SERVICE} -a ${KEYCHAIN_ACCOUNT} -w "${secret}"\n`,
  }),
  accepts: (secret) => !QUOTE_OR_BACKSLASH.test(secret),
};

// Windows has no native command that reads a stored secret back (`cmdkey` only writes), so it has no entry.
const COMMANDS_BY_PLATFORM: ReadonlyMap<NodeJS.Platform, KeychainCommands> = new Map([
  ['linux', SECRET_TOOL],
  ['darwin', SECURITY],
]);

export const keychainCommandsFor = (platform: NodeJS.Platform): KeychainCommands | undefined =>
  COMMANDS_BY_PLATFORM.get(platform);
