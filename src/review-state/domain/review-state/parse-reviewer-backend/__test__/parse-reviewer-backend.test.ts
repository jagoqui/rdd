import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import { parseReviewerBackend } from '#review-state/domain/review-state/parse-reviewer-backend/parse-reviewer-backend.ts';

vi.mock('#review-state/domain/review-state/is-record/is-record.ts');

const roleModel = { model: 'gpt-x', reasoningEffort: 'high' };
const valid = {
  baseUrl: 'https://api.example.com/v1',
  temperature: 0,
  roles: { lens: roleModel, refuter: { model: 'm2' }, validator: roleModel },
};

describe('parseReviewerBackend', () => {
  beforeEach(() => {
    vi.mocked(isRecord).mockImplementation((value) => typeof value === 'object' && value !== null);
  });

  it('parses the base URL, the temperature and the three role models', () => {
    expect(parseReviewerBackend({ ...valid, extra: true })).toEqual(valid);
  });

  it.each([
    ['not an object', 'text'],
    ['a missing base URL', { ...valid, baseUrl: undefined }],
    ['a non-text base URL', { ...valid, baseUrl: 4 }],
    ['a text temperature', { ...valid, temperature: '0' }],
    ['a missing roles object', { ...valid, roles: undefined }],
    ['a missing refuter', { ...valid, roles: { ...valid.roles, refuter: undefined } }],
    ['an empty model', { ...valid, roles: { ...valid.roles, lens: { model: '' } } }],
    ['a non-text effort', { ...valid, roles: { ...valid.roles, validator: { model: 'm', reasoningEffort: 3 } } }],
    ['a role that is not an object', { ...valid, roles: { ...valid.roles, lens: 'm' } }],
  ])('rejects %s', (_label, value) => {
    expect(parseReviewerBackend(value)).toBeUndefined();
  });
});
