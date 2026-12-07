import { resolveReviewerBackend } from '#reviewer-backend/domain/frozen-reviewer-backend/resolve-reviewer-backend/resolve-reviewer-backend.ts';
import { resolveRoleModels } from '#reviewer-backend/domain/frozen-reviewer-backend/resolve-role-models/resolve-role-models.ts';
import { normalizeBaseUrl } from '#reviewer-backend/domain/reviewer-endpoint/normalize-base-url/normalize-base-url.ts';
import type { ReviewerSettings } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.model.ts';

vi.mock('#reviewer-backend/domain/reviewer-endpoint/normalize-base-url/normalize-base-url.ts');
vi.mock('#reviewer-backend/domain/frozen-reviewer-backend/resolve-role-models/resolve-role-models.ts');

const roles = { lens: { model: 'l' }, refuter: { model: 'r', reasoningEffort: 'low' }, validator: { model: 'v' } };
const baseSettings: ReviewerSettings = { baseUrl: 'raw-url', models: { default: { model: 'd' }, roles: {} } };

const resolve = (settings: ReviewerSettings, credentialAvailable = true) =>
  resolveReviewerBackend({ settings, credentialAvailable });

const unavailable = (reason: string) => ({ kind: 'unavailable', reason });

describe('resolveReviewerBackend', () => {
  beforeEach(() => {
    vi.mocked(normalizeBaseUrl).mockImplementation((raw) =>
      raw === 'bad' ? { kind: 'invalid' } : { kind: 'valid', baseUrl: `norm:${raw}` },
    );
    vi.mocked(resolveRoleModels).mockReturnValue(roles);
  });

  it('is ready with the normalized URL, the frozen temperature and the resolved roles', () => {
    expect(resolve(baseSettings)).toEqual({
      kind: 'ready',
      backend: { baseUrl: 'norm:raw-url', temperature: 0, roles },
    });
    expect(normalizeBaseUrl).toHaveBeenCalledWith('raw-url');
    expect(resolveRoleModels).toHaveBeenCalledWith(baseSettings.models);
  });

  it('reports the missing configuration without looking further', () => {
    expect(resolve({ models: { roles: {} } }, false)).toEqual(unavailable('reviewer_backend_not_configured'));
    expect(normalizeBaseUrl).not.toHaveBeenCalled();
  });

  it('reports an invalid endpoint before the credential', () => {
    expect(resolve({ ...baseSettings, baseUrl: 'bad' }, false)).toEqual(unavailable('reviewer_endpoint_invalid'));
  });

  it('reports an endpoint outside the allowlist', () => {
    const allowlist = { baseUrls: ['norm:other'], models: [] };

    expect(resolve({ ...baseSettings, allowlist })).toEqual(unavailable('reviewer_endpoint_not_allowed'));
  });

  it('allows nothing with an empty allowlist of URLs', () => {
    expect(resolve({ ...baseSettings, allowlist: { baseUrls: [], models: [] } })).toEqual(
      unavailable('reviewer_endpoint_not_allowed'),
    );
  });

  it('accepts the endpoint when the normalized form is in the allowlist', () => {
    const allowlist = { baseUrls: ['norm:raw-url'], models: [] };

    expect(resolve({ ...baseSettings, allowlist }).kind).toBe('ready');
  });

  it('reports a missing model before checking the model allowlist and the credential', () => {
    vi.mocked(resolveRoleModels).mockReturnValue(undefined);
    const allowlist = { baseUrls: ['norm:raw-url'], models: ['x'] };

    expect(resolve({ ...baseSettings, allowlist }, false)).toEqual(unavailable('reviewer_model_missing'));
  });

  it('reports a resolved model outside a non-empty model allowlist', () => {
    const allowlist = { baseUrls: ['norm:raw-url'], models: ['l', 'r'] };

    expect(resolve({ ...baseSettings, allowlist })).toEqual(unavailable('reviewer_model_not_allowed'));
  });

  it('accepts every resolved model found in the model allowlist', () => {
    const allowlist = { baseUrls: ['norm:raw-url'], models: ['l', 'r', 'v', 'unused'] };

    expect(resolve({ ...baseSettings, allowlist }).kind).toBe('ready');
  });

  it('allows any model when the model allowlist is empty', () => {
    const allowlist = { baseUrls: ['norm:raw-url'], models: [] };

    expect(resolve({ ...baseSettings, allowlist }).kind).toBe('ready');
  });

  it('reports the missing credential last', () => {
    expect(resolve(baseSettings, false)).toEqual(unavailable('reviewer_credential_missing'));
  });
});
