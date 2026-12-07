import { parseReviewerModels } from '#reviewer-backend/domain/reviewer-settings/parse-reviewer-models/parse-reviewer-models.ts';
import { parseRoleModel } from '#reviewer-backend/domain/reviewer-settings/parse-role-model/parse-role-model.ts';

vi.mock('#reviewer-backend/domain/reviewer-settings/parse-role-model/parse-role-model.ts');

const absent = { kind: 'absent' } as const;
const valid = (model: string) => ({ kind: 'valid', value: { model } }) as const;

describe('parseReviewerModels', () => {
  it('yields empty models for an absent object without parsing roles', () => {
    expect(parseReviewerModels(undefined)).toEqual({ roles: {} });
    expect(parseRoleModel).not.toHaveBeenCalled();
  });

  it.each([null, 'models', 1, []])('marks %j as invalid', (raw) => {
    expect(parseReviewerModels(raw)).toBeUndefined();
  });

  it('yields empty models when every entry is absent', () => {
    vi.mocked(parseRoleModel).mockReturnValue(absent);

    expect(parseReviewerModels({})).toEqual({ roles: {} });
  });

  it('reads the default and each role through its key', () => {
    vi.mocked(parseRoleModel).mockImplementation((raw) => (typeof raw === 'string' ? valid(raw) : absent));

    expect(parseReviewerModels({ default: 'd', lens: 'l', refuter: 'r', validator: 'v', other: 'x' })).toEqual({
      default: { model: 'd' },
      roles: { lens: { model: 'l' }, refuter: { model: 'r' }, validator: { model: 'v' } },
    });
  });

  it('omits the default when it is absent and keeps only present roles', () => {
    vi.mocked(parseRoleModel).mockImplementation((raw) => (raw === 'l' ? valid('l') : absent));

    expect(parseReviewerModels({ lens: 'l', refuter: 'x' })).toEqual({ roles: { lens: { model: 'l' } } });
  });

  it.each(['default', 'lens', 'refuter', 'validator'])('is invalid when the %s entry is invalid', (key) => {
    vi.mocked(parseRoleModel).mockImplementation((raw) => (raw === 'bad' ? { kind: 'invalid' } : valid('ok')));

    expect(
      parseReviewerModels({ default: 'ok', lens: 'ok', refuter: 'ok', validator: 'ok', [key]: 'bad' }),
    ).toBeUndefined();
  });
});
