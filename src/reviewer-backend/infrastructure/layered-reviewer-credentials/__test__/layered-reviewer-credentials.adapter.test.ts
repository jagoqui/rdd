import type { ReviewerCredentials } from '#reviewer-backend/application/ports/reviewer-credentials.port.ts';
import { createLayeredReviewerCredentials } from '#reviewer-backend/infrastructure/layered-reviewer-credentials/layered-reviewer-credentials.adapter.ts';

const source = (key: string | undefined): ReviewerCredentials => ({ apiKey: vi.fn(async () => key) });

describe('createLayeredReviewerCredentials', () => {
  it('answers the first key and does not read the later sources', async () => {
    const later = source('keychain');

    await expect(createLayeredReviewerCredentials([source('env'), later]).apiKey()).resolves.toBe('env');

    expect(later.apiKey).not.toHaveBeenCalled();
  });

  it('falls through to the next source when the first has no key', async () => {
    await expect(createLayeredReviewerCredentials([source(undefined), source('keychain')]).apiKey()).resolves.toBe(
      'keychain',
    );
  });

  it.each([[[]], [[undefined, undefined]]])('has no key when no source holds one (%j)', async (keys) => {
    await expect(createLayeredReviewerCredentials(keys.map(source)).apiKey()).resolves.toBeUndefined();
  });

  it('reads every source at every call, so a key saved later is picked up', async () => {
    let stored: string | undefined;
    const layered = createLayeredReviewerCredentials([source(undefined), { apiKey: async () => stored }]);
    await expect(layered.apiKey()).resolves.toBeUndefined();
    stored = 'saved';

    await expect(layered.apiKey()).resolves.toBe('saved');
  });
});
