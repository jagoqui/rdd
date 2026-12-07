import { reject } from '#review-capture/domain/admission/reject/reject.ts';

describe('reject', () => {
  it('builds a typed rejection with its detail', () => {
    expect(reject('coverage', 'missing_frozen_manifest_paths:2')).toEqual({
      kind: 'rejected',
      reason: 'coverage',
      detail: 'missing_frozen_manifest_paths:2',
    });
  });

  it('omits the detail key when none is given', () => {
    expect(reject('incomplete')).toStrictEqual({ kind: 'rejected', reason: 'incomplete' });
  });
});
