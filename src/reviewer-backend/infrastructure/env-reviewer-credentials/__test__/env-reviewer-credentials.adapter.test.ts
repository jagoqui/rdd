import { createEnvReviewerCredentials } from '#reviewer-backend/infrastructure/env-reviewer-credentials/env-reviewer-credentials.adapter.ts';

const KEY = 'RDD_REVIEWER_API_KEY';

describe('createEnvReviewerCredentials', () => {
  it('reads the trimmed key from RDD_REVIEWER_API_KEY', () => {
    expect(createEnvReviewerCredentials({ RDD_REVIEWER_API_KEY: '  sk-1 \n' }).apiKey()).toBe('sk-1');
  });

  it.each([undefined, '', '   '])('has no key when the variable is %j', (value) => {
    expect(createEnvReviewerCredentials({ RDD_REVIEWER_API_KEY: value }).apiKey()).toBeUndefined();
  });

  it.each(['sk\nX', 'sk-\u2603', 'sk with space', 'sk\tX'])(
    'has no key when %j cannot be sent as an Authorization header value',
    (value) => {
      expect(createEnvReviewerCredentials({ RDD_REVIEWER_API_KEY: value }).apiKey()).toBeUndefined();
    },
  );

  it('ignores every other variable', () => {
    expect(createEnvReviewerCredentials({ OPENAI_API_KEY: 'sk-other' }).apiKey()).toBeUndefined();
  });

  it('reads the environment at every call, so a rotated key is picked up', () => {
    const env: Record<string, string | undefined> = { [KEY]: 'old' };
    const credentials = createEnvReviewerCredentials(env);
    env[KEY] = 'new';

    expect(credentials.apiKey()).toBe('new');
  });
});
