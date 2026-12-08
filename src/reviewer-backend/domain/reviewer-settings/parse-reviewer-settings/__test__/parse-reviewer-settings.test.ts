import { parseReviewerAllowlist } from '#reviewer-backend/domain/reviewer-settings/parse-reviewer-allowlist/parse-reviewer-allowlist.ts';
import { parseReviewerModels } from '#reviewer-backend/domain/reviewer-settings/parse-reviewer-models/parse-reviewer-models.ts';
import { parseReviewerSettings } from '#reviewer-backend/domain/reviewer-settings/parse-reviewer-settings/parse-reviewer-settings.ts';
import { BASE_URL_KEY } from '#reviewer-backend/domain/reviewer-settings/reviewer-settings.constants.ts';

vi.mock('#reviewer-backend/domain/reviewer-settings/parse-reviewer-models/parse-reviewer-models.ts');
vi.mock('#reviewer-backend/domain/reviewer-settings/parse-reviewer-allowlist/parse-reviewer-allowlist.ts');

const models = { default: { model: 'd' }, roles: {} };
const allowlist = { baseUrls: ['https://a.example'], models: [] };

describe('parseReviewerSettings', () => {
  beforeEach(() => {
    vi.mocked(parseReviewerModels).mockReturnValue(models);
    vi.mocked(parseReviewerAllowlist).mockReturnValue({ kind: 'absent' });
  });

  it.each([null, undefined, 'x', 1, []])('marks %j as invalid', (raw) => {
    expect(parseReviewerSettings(raw)).toEqual({ kind: 'invalid' });
  });

  it('accepts an empty object with empty models and nothing else', () => {
    vi.mocked(parseReviewerModels).mockReturnValue({ roles: {} });

    expect(parseReviewerSettings({})).toEqual({ kind: 'valid', settings: { models: { roles: {} } } });
    expect(parseReviewerModels).toHaveBeenCalledWith(undefined);
    expect(parseReviewerAllowlist).toHaveBeenCalledWith(undefined);
  });

  it('keeps the base URL verbatim and passes the sections to their parsers', () => {
    vi.mocked(parseReviewerAllowlist).mockReturnValue({ kind: 'valid', value: allowlist });

    expect(
      parseReviewerSettings({ [BASE_URL_KEY]: ' HTTPS://X/ ', models: { m: 1 }, allowlist: { a: 1 }, extra: true }),
    ).toEqual({ kind: 'valid', settings: { baseUrl: ' HTTPS://X/ ', models, allowlist } });
    expect(parseReviewerModels).toHaveBeenCalledWith({ m: 1 });
    expect(parseReviewerAllowlist).toHaveBeenCalledWith({ a: 1 });
  });

  it.each([{ [BASE_URL_KEY]: 1 }, { [BASE_URL_KEY]: null }, { [BASE_URL_KEY]: {} }])(
    'fails on a wrong base URL type in %j',
    (raw) => {
      expect(parseReviewerSettings(raw)).toEqual({ kind: 'invalid' });
    },
  );

  it('fails when the models are invalid', () => {
    vi.mocked(parseReviewerModels).mockReturnValue(undefined);

    expect(parseReviewerSettings({})).toEqual({ kind: 'invalid' });
  });

  it('fails when the allowlist is invalid', () => {
    vi.mocked(parseReviewerAllowlist).mockReturnValue({ kind: 'invalid' });

    expect(parseReviewerSettings({})).toEqual({ kind: 'invalid' });
  });
});
