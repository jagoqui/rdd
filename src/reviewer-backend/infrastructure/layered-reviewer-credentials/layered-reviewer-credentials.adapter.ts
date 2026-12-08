import type { ReviewerCredentials } from '#reviewer-backend/application/ports/reviewer-credentials.port.ts';

// The first source that holds a key wins, in order; each is read at use time, so a rotated key is picked up.
export const createLayeredReviewerCredentials = (sources: ReadonlyArray<ReviewerCredentials>): ReviewerCredentials => ({
  apiKey: async () => {
    for (const source of sources) {
      const key = await source.apiKey();
      if (key !== undefined) {
        return key;
      }
    }
    return undefined;
  },
});
