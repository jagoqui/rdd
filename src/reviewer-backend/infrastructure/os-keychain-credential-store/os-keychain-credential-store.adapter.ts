import type {
  CredentialSaveOutcome,
  ReviewerCredentialStore,
} from '#reviewer-backend/application/ports/reviewer-credential-store.port.ts';
import { normalizeReviewerApiKey } from '#reviewer-backend/domain/reviewer-api-key/normalize-reviewer-api-key.ts';
import { keychainCommandsFor } from '#reviewer-backend/infrastructure/os-keychain-credential-store/keychain-commands.ts';
import type { OsKeychainOptions } from '#reviewer-backend/infrastructure/os-keychain-credential-store/os-keychain-credential-store.model.ts';

const failed = (
  reason: 'unsupported_platform' | 'keychain_unavailable' | 'secret_not_storable',
): CredentialSaveOutcome => ({
  kind: 'failed',
  reason,
});

// D8: the reviewer key lives in the OS keychain, reached only through its native command. No outcome, error or
// message of this store ever carries the secret.
export const createOsKeychainCredentialStore = ({ platform, runner }: OsKeychainOptions): ReviewerCredentialStore => {
  const commands = keychainCommandsFor(platform);
  const apiKey = async (): Promise<string | undefined> => {
    if (commands === undefined) {
      return undefined;
    }
    const outcome = await runner.run(commands.read);
    return outcome.kind === 'exited' && outcome.exitCode === 0 ? normalizeReviewerApiKey(outcome.stdout) : undefined;
  };
  return {
    apiKey,
    save: async (secret) => {
      if (commands === undefined) {
        return failed('unsupported_platform');
      }
      const key = normalizeReviewerApiKey(secret);
      if (key === undefined || key !== secret || !commands.accepts(key)) {
        return failed('secret_not_storable');
      }
      const written = await runner.run(commands.write(key));
      const stored = written.kind === 'exited' && written.exitCode === 0 && (await apiKey()) === key;
      return stored ? { kind: 'saved' } : failed('keychain_unavailable');
    },
  };
};
