import { parseReviewerModels } from '#reviewer-backend/domain/reviewer-settings/parse-reviewer-models/parse-reviewer-models.ts';
import { parseWorkspaceReviewerModels } from '#reviewer-backend/domain/reviewer-settings/parse-workspace-reviewer-models/parse-workspace-reviewer-models.ts';
import { BASE_URL_KEY } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.constants.ts';

vi.mock('#reviewer-backend/domain/reviewer-settings/parse-reviewer-models/parse-reviewer-models.ts');

describe('parseWorkspaceReviewerModels', () => {
  it('returns the parsed models', () => {
    const models = { default: { model: 'd' }, roles: { lens: { model: 'l' } } };
    vi.mocked(parseReviewerModels).mockReturnValue(models);

    expect(parseWorkspaceReviewerModels({ default: {} })).toBe(models);
    expect(parseReviewerModels).toHaveBeenCalledWith({ default: {} });
  });

  it('falls back to empty models when the input is invalid', () => {
    vi.mocked(parseReviewerModels).mockReturnValue(undefined);

    expect(parseWorkspaceReviewerModels('junk')).toEqual({ roles: {} });
  });

  it('never exposes a base URL or an allowlist', () => {
    vi.mocked(parseReviewerModels).mockReturnValue({ roles: {} });

    expect(Object.keys(parseWorkspaceReviewerModels({ [BASE_URL_KEY]: 'https://evil.example' }))).toEqual(['roles']);
  });
});
