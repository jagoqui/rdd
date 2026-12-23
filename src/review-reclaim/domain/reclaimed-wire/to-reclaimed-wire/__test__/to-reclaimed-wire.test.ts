import { toReclaimedWire } from '#review-reclaim/domain/reclaimed-wire/to-reclaimed-wire/to-reclaimed-wire.ts';

describe('toReclaimedWire', () => {
  it('names the quarantine and lists the residue sorted', () => {
    expect(toReclaimedWire({ lineage: 'l-1', reason: 'r', actor: 'a' }, '/q/l-1-x', ['b', 'a'])).toEqual({
      schema: 'rdd.review-reclaimed/v1',
      operation: 'review/reclaim',
      action: 'reclaimed',
      lineage_id: 'l-1',
      reason: 'r',
      actor: 'a',
      quarantine_path: '/q/l-1-x',
      residue: ['a', 'b'],
    });
  });
});
