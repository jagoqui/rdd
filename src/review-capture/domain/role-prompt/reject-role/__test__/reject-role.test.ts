import { rejectRole } from '#review-capture/domain/role-prompt/reject-role/reject-role.ts';

describe('rejectRole', () => {
  it('builds a typed rejection with its reason and detail', () => {
    expect(rejectRole('malformed', 'results is not a list')).toEqual({
      kind: 'rejected',
      reason: 'malformed',
      detail: 'results is not a list',
    });
  });
});
