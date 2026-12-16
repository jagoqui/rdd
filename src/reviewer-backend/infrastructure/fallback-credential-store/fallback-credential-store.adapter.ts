import type { ReviewerCredentialStore } from '#reviewer-backend/application/ports/reviewer-credential-store.port.ts';

// The primary store is the OS keychain. When it is absent or unreachable the key goes to the fallback instead, so
// "connect once" still works; a secret the primary judged unstorable is not storable anywhere and is not retried.
export const createFallbackCredentialStore = (
  primary: ReviewerCredentialStore,
  fallback: ReviewerCredentialStore,
): ReviewerCredentialStore => ({
  apiKey: async () => (await primary.apiKey()) ?? fallback.apiKey(),
  save: async (secret) => {
    const outcome = await primary.save(secret);
    return outcome.kind === 'failed' && outcome.reason !== 'secret_not_storable' ? fallback.save(secret) : outcome;
  },
});
