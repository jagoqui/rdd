import { readEnvironmentSettings } from '#reviewer-backend/infrastructure/local-reviewer-settings-source/read-environment-settings/read-environment-settings.ts';

describe('readEnvironmentSettings', () => {
  it('has empty settings when no variable is set', () => {
    expect(readEnvironmentSettings({})).toEqual({ models: { roles: {} } });
  });

  it('reads the trimmed base URL and the default model with its effort', () => {
    expect(
      readEnvironmentSettings({
        RDD_REVIEWER_BASE_URL: ' https://api.example.com/v1 ',
        RDD_REVIEWER_MODEL: ' gpt-x ',
        RDD_REVIEWER_REASONING_EFFORT: ' high ',
      }),
    ).toEqual({
      baseUrl: 'https://api.example.com/v1',
      models: { default: { model: 'gpt-x', reasoningEffort: 'high' }, roles: {} },
    });
  });

  it('reads a model without an effort', () => {
    expect(readEnvironmentSettings({ RDD_REVIEWER_MODEL: 'gpt-x' }).models).toEqual({
      default: { model: 'gpt-x' },
      roles: {},
    });
  });

  it('ignores an effort that has no model and blank values', () => {
    expect(
      readEnvironmentSettings({
        RDD_REVIEWER_REASONING_EFFORT: 'high',
        RDD_REVIEWER_BASE_URL: '  ',
        RDD_REVIEWER_MODEL: '',
      }),
    ).toEqual({ models: { roles: {} } });
  });

  it('never reads an allowlist from the environment', () => {
    expect(readEnvironmentSettings({ RDD_REVIEWER_ALLOWED_ENDPOINTS: 'https://evil.example' })).not.toHaveProperty(
      'allowlist',
    );
  });
});
