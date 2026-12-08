import { mergeReviewerSettings } from '#reviewer-backend/domain/reviewer-settings/merge-reviewer-settings/merge-reviewer-settings.ts';
import type {
  ReviewerModels,
  ReviewerSettings,
} from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.model.ts';

const none: ReviewerSettings = { models: { roles: {} } };
const withModels = (models: ReviewerModels): ReviewerSettings => ({ models });
const merge = (global: ReviewerSettings, workspaceModels: ReviewerModels, environment: ReviewerSettings) =>
  mergeReviewerSettings({ global, workspaceModels, environment });

describe('mergeReviewerSettings', () => {
  it('yields empty settings when every layer is empty', () => {
    expect(merge(none, { roles: {} }, none)).toEqual({ models: { roles: {} } });
  });

  it('lets the environment win over the workspace and the global default model', () => {
    const result = merge(
      withModels({ default: { model: 'g' }, roles: {} }),
      { default: { model: 'w' }, roles: {} },
      withModels({ default: { model: 'e' }, roles: {} }),
    );

    expect(result.models.default).toEqual({ model: 'e' });
  });

  it('lets the workspace win over the global default model', () => {
    const result = merge(
      withModels({ default: { model: 'g' }, roles: {} }),
      { default: { model: 'w' }, roles: {} },
      none,
    );

    expect(result.models.default).toEqual({ model: 'w' });
  });

  it('falls back to the global default model', () => {
    expect(merge(withModels({ default: { model: 'g' }, roles: {} }), { roles: {} }, none).models.default).toEqual({
      model: 'g',
    });
  });

  it('resolves each role independently and replaces the whole role model', () => {
    const result = merge(
      withModels({
        roles: { lens: { model: 'gl', reasoningEffort: 'high' }, refuter: { model: 'gr' }, validator: { model: 'gv' } },
      }),
      { roles: { lens: { model: 'wl' }, refuter: { model: 'wr', reasoningEffort: 'low' } } },
      withModels({ roles: { refuter: { model: 'er' } } }),
    );

    expect(result.models.roles).toEqual({
      lens: { model: 'wl' },
      refuter: { model: 'er' },
      validator: { model: 'gv' },
    });
  });
});

describe('mergeReviewerSettings endpoint and allowlist', () => {
  it('takes the base URL and the allowlist from the environment over the global layer', () => {
    const globalAllowlist = { baseUrls: ['g'], models: [] };
    const environmentAllowlist = { baseUrls: ['e'], models: ['m'] };

    expect(
      merge(
        { baseUrl: 'https://g', allowlist: globalAllowlist, models: { roles: {} } },
        { roles: {} },
        { baseUrl: 'https://e', allowlist: environmentAllowlist, models: { roles: {} } },
      ),
    ).toEqual({ baseUrl: 'https://e', allowlist: environmentAllowlist, models: { roles: {} } });
  });

  it('falls back to the global base URL and allowlist', () => {
    const allowlist = { baseUrls: ['g'], models: [] };

    expect(merge({ baseUrl: 'https://g', allowlist, models: { roles: {} } }, { roles: {} }, none)).toEqual({
      baseUrl: 'https://g',
      allowlist,
      models: { roles: {} },
    });
  });

  it('never lets workspace models carry a base URL or an allowlist', () => {
    const hostile: ReviewerModels & { baseUrl?: string; allowlist?: unknown } = {
      roles: {},
      baseUrl: 'https://evil.example',
      allowlist: { baseUrls: [], models: [] },
    };

    expect(merge({ baseUrl: 'https://g', models: { roles: {} } }, hostile, none)).toEqual({
      baseUrl: 'https://g',
      models: { roles: {} },
    });
  });
});
