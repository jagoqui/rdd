import {
  DPAPI_DIRECTORY,
  DPAPI_FILE,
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

// Windows has no command-line credential reader (`cmdkey` only writes), so the key is sealed with DPAPI through the
// PowerShell that ships with every Windows: `ConvertFrom-SecureString` encrypts for the current user and machine. The
// secret goes through stdin and the sealed text is kept under %APPDATA%; the arguments carry only this fixed script.
const DPAPI_PATH = `(Join-Path (Join-Path $env:APPDATA '${DPAPI_DIRECTORY}') '${DPAPI_FILE}')`;
const POWERSHELL_FLAGS = ['-NoProfile', '-NonInteractive', '-Command'] as const;
// Windows PowerShell 5.1 started from PowerShell 7 inherits its PSModulePath and then cannot load its own security
// module ("the module could not be loaded"), so the path is reset to the machine default before any cmdlet resolves.
const RESET_MODULE_PATH = "$env:PSModulePath = [Environment]::GetEnvironmentVariable('PSModulePath', 'Machine')";
const DPAPI_WRITE_SCRIPT = [
  RESET_MODULE_PATH,
  "$ErrorActionPreference = 'Stop'",
  `$path = ${DPAPI_PATH}`,
  'New-Item -ItemType Directory -Force -Path (Split-Path $path) | Out-Null',
  '[Console]::In.ReadToEnd().Trim() | ConvertTo-SecureString -AsPlainText -Force | ConvertFrom-SecureString | Set-Content -NoNewline -Path $path',
].join('; ');
const DPAPI_READ_SCRIPT = [
  RESET_MODULE_PATH,
  "$ErrorActionPreference = 'Stop'",
  `$secure = Get-Content -Raw -Path ${DPAPI_PATH} | ConvertTo-SecureString`,
  '[Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))',
].join('; ');

const DPAPI: KeychainCommands = {
  read: { file: 'powershell.exe', args: [...POWERSHELL_FLAGS, DPAPI_READ_SCRIPT] },
  write: (secret) => ({ file: 'powershell.exe', args: [...POWERSHELL_FLAGS, DPAPI_WRITE_SCRIPT], stdin: secret }),
  accepts: () => true,
};

const COMMANDS_BY_PLATFORM: ReadonlyMap<NodeJS.Platform, KeychainCommands> = new Map([
  ['linux', SECRET_TOOL],
  ['darwin', SECURITY],
  ['win32', DPAPI],
]);

export const keychainCommandsFor = (platform: NodeJS.Platform): KeychainCommands | undefined =>
  COMMANDS_BY_PLATFORM.get(platform);
