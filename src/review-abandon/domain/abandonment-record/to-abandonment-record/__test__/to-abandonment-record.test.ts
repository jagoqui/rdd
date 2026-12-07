import { createAbandonableAuthority } from '#review-abandon/domain/abandonable-authority/abandonable-authority.mock.ts';
import { toAbandonmentRecord } from '#review-abandon/domain/abandonment-record/to-abandonment-record/to-abandonment-record.ts';

describe('toAbandonmentRecord', () => {
  it('keeps only the minimal terminal facts of the discarded lineage', () => {
    const { state } = createAbandonableAuthority({ status: 'invalidated' });

    expect(
      toAbandonmentRecord(state, { reason: 'operator_disposition', actor: 'maintainer' }, '2026-12-07T10:00:00.000Z'),
    ).toEqual({
      schema: 'rdd.review-abandoned-record/v1',
      lineage: state.lineage,
      reason: 'operator_disposition',
      actor: 'maintainer',
      abandonedAt: '2026-12-07T10:00:00.000Z',
      status: 'invalidated',
      targetIdentity: state.target.identity,
    });
  });
});
