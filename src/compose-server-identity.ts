import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

import { CONSENT_CHANNEL, SHA256_PREFIX, UNREADABLE_ENTRY_SHA256 } from '#compose-server-identity.constants.ts';
import type { IdentityFacts } from '#compose-server-identity.model.ts';
import type { CoreVerbHandlersOptions } from '#compose-verb-handlers-core-options.model.ts';

const sha256Of = (content: string | Uint8Array): string => createHash('sha256').update(content).digest('hex');

// The running entry file is the executable; when it cannot be read the identity carries a fixed all-zero hash instead.
const executableHashOf = (entryFile: string | undefined): string => {
  if (entryFile === undefined) {
    return UNREADABLE_ENTRY_SHA256;
  }
  try {
    return `${SHA256_PREFIX}${sha256Of(readFileSync(entryFile))}`;
  } catch {
    return UNREADABLE_ENTRY_SHA256;
  }
};

export const createServerIdentity = ({
  packageName,
  packageVersion,
  entryFile,
}: IdentityFacts): CoreVerbHandlersOptions['identity'] => {
  const executableSha256 = executableHashOf(entryFile);
  return {
    packageName,
    packageVersion,
    releaseChannel: packageVersion.includes('-') ? 'prerelease' : 'stable',
    buildId: `${SHA256_PREFIX}${sha256Of(`${packageName}@${packageVersion}\n${executableSha256}`)}`,
    executableSha256,
    consentChannel: CONSENT_CHANNEL,
  };
};
