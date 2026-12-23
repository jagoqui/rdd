import { parseReclaimRequest } from '#review-reclaim/domain/reclaim-request/parse-reclaim-request/parse-reclaim-request.ts';

const valid = { lineage: 'review-1', reason: 'stuck after a crash', actor: 'maintainer' };

describe('parseReclaimRequest', () => {
  it('accepts a lineage with a free-form reason and trims reason and actor', () => {
    expect(parseReclaimRequest({ ...valid, reason: ' stuck ', actor: ' me ' })).toEqual({
      kind: 'valid',
      request: { lineage: 'review-1', reason: 'stuck', actor: 'me' },
    });
  });

  it.each([
    [{ ...valid, lineage: undefined }, 'lineage'],
    [{ ...valid, lineage: 'Not A Lineage' }, 'lineage'],
    [{ ...valid, lineage: 'a'.repeat(129) }, 'lineage'],
    [{ ...valid, reason: undefined }, 'reason'],
    [{ ...valid, reason: '   ' }, 'reason'],
    [{ ...valid, reason: 'two\nlines' }, 'reason'],
    [{ ...valid, reason: 'x'.repeat(257) }, 'reason'],
    [{ ...valid, actor: '' }, 'actor'],
  ])('refuses %j naming %s', (raw, field) => {
    expect(parseReclaimRequest(raw)).toEqual({ kind: 'invalid', field });
  });
});
