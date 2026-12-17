import type {
  CredentialSaveOutcome,
  ReviewerCredentialStore,
} from '#reviewer-backend/application/ports/reviewer-credential-store.port.ts';
import { createFallbackCredentialStore } from '#reviewer-backend/infrastructure/fallback-credential-store/fallback-credential-store.adapter.ts';

const store = (key: string | undefined, outcome: CredentialSaveOutcome): ReviewerCredentialStore => ({
  apiKey: vi.fn(() => Promise.resolve(key)),
  save: vi.fn(() => Promise.resolve(outcome)),
});

const saved: CredentialSaveOutcome = { kind: 'saved' };
const failed = (
  reason: 'unsupported_platform' | 'keychain_unavailable' | 'secret_not_storable',
): CredentialSaveOutcome => ({
  kind: 'failed',
  reason,
});

describe('createFallbackCredentialStore', () => {
  it('reads the primary first and the fallback only when the primary has no key', async () => {
    await expect(createFallbackCredentialStore(store('a', saved), store('b', saved)).apiKey()).resolves.toBe('a');
    await expect(createFallbackCredentialStore(store(undefined, saved), store('b', saved)).apiKey()).resolves.toBe('b');
  });

  it('saves to the primary and leaves the fallback untouched when it succeeds', async () => {
    const fallback = store(undefined, saved);

    await expect(createFallbackCredentialStore(store(undefined, saved), fallback).save('k')).resolves.toEqual(saved);

    expect(fallback.save).not.toHaveBeenCalled();
  });

  it.each(['unsupported_platform', 'keychain_unavailable'] as const)(
    'saves to the fallback when the primary fails with %s',
    async (reason) => {
      const fallback = store(undefined, saved);

      await expect(
        createFallbackCredentialStore(store(undefined, failed(reason)), fallback).save('k'),
      ).resolves.toEqual(saved);

      expect(fallback.save).toHaveBeenCalledWith('k');
    },
  );

  it('does not retry a secret the primary judged unstorable', async () => {
    const fallback = store(undefined, saved);
    const refused = failed('secret_not_storable');

    await expect(createFallbackCredentialStore(store(undefined, refused), fallback).save('k')).resolves.toEqual(
      refused,
    );

    expect(fallback.save).not.toHaveBeenCalled();
  });
});
