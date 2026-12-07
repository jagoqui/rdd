import { checkInspectionStatus } from '#review-capture/domain/admission/check-inspection-status/check-inspection-status.ts';

describe('checkInspectionStatus', () => {
  it('lets a completed inspection through', () => {
    expect(checkInspectionStatus({ status: 'completed', paths: ['a.go'] })).toBeUndefined();
  });

  it.each(['incomplete', 'ambiguous', 'out_of_scope', 'binding_mismatch'] as const)(
    'maps the typed status %s to the same rejection and names the reason',
    (status) => {
      expect(checkInspectionStatus({ status, paths: [], reason: 'the immutable inspection timed out' })).toEqual({
        kind: 'rejected',
        reason: status,
        detail: 'inspection.status is not completed: the immutable inspection timed out',
      });
    },
  );

  it('names a missing reason', () => {
    expect(checkInspectionStatus({ status: 'incomplete', paths: [] })).toEqual({
      kind: 'rejected',
      reason: 'incomplete',
      detail: 'inspection.status is not completed: no reason given',
    });
  });
});
