import { resolveConfiguredBackend } from '#reviewer-backend/application/resolve-configured-backend/resolve-configured-backend.use-case.ts';
import { resolveReviewerBackend } from '#reviewer-backend/domain/frozen-reviewer-backend/resolve-reviewer-backend/resolve-reviewer-backend.ts';
import { mergeReviewerSettings } from '#reviewer-backend/domain/reviewer-settings/merge-reviewer-settings/merge-reviewer-settings.ts';

vi.mock('#reviewer-backend/domain/reviewer-settings/merge-reviewer-settings/merge-reviewer-settings.ts');
vi.mock('#reviewer-backend/domain/frozen-reviewer-backend/resolve-reviewer-backend/resolve-reviewer-backend.ts');

const layers = {
  global: { models: { roles: {} } },
  workspaceModels: { roles: {} },
  environment: { models: { roles: {} } },
};
const merged = { baseUrl: 'https://api.example.com/v1', models: { roles: {} } };
const resolution = { kind: 'unavailable', reason: 'reviewer_model_missing' } as const;

const ports = (apiKey: string | undefined, reading: 'valid' | 'invalid' = 'valid') => ({
  settings: {
    read: vi.fn(async () => (reading === 'valid' ? { kind: 'valid' as const, layers } : { kind: 'invalid' as const })),
  },
  credentials: { apiKey: vi.fn(async () => apiKey) },
});

describe('resolveConfiguredBackend', () => {
  beforeEach(() => {
    vi.mocked(mergeReviewerSettings).mockReturnValue(merged);
    vi.mocked(resolveReviewerBackend).mockReturnValue(resolution);
  });

  it('merges the layers and resolves the backend with the credential availability', async () => {
    await expect(resolveConfiguredBackend(ports('sk-1'))).resolves.toBe(resolution);

    expect(mergeReviewerSettings).toHaveBeenCalledWith(layers);
    expect(resolveReviewerBackend).toHaveBeenCalledWith({ settings: merged, credentialAvailable: true });
  });

  it('reports the credential as unavailable when there is no key', async () => {
    await resolveConfiguredBackend(ports(undefined));

    expect(resolveReviewerBackend).toHaveBeenCalledWith({ settings: merged, credentialAvailable: false });
  });

  it('is unavailable with a typed reason when a settings source is invalid, without resolving', async () => {
    await expect(resolveConfiguredBackend(ports('sk-1', 'invalid'))).resolves.toEqual({
      kind: 'unavailable',
      reason: 'reviewer_settings_invalid',
    });
    expect(resolveReviewerBackend).not.toHaveBeenCalled();
  });
});
