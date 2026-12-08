import { parseEscalation } from '#assessment/domain/escalation/parse-escalation/parse-escalation.ts';

describe('parseEscalation', () => {
  it('answers none when neither the item nor the reason is given', () => {
    expect(parseEscalation({})).toEqual({ kind: 'none' });
  });

  it.each([
    [1, 'irreversible_data'],
    [2, 'security'],
    [3, 'consumed_contract'],
    [4, 'concurrency'],
    [5, 'delivery_environment'],
    [6, 'untested_regression'],
  ])('accepts item %i and its id %s', (number, id) => {
    const expected = { kind: 'escalated', item: expect.objectContaining({ number, id }), reason: 'why' };

    expect(parseEscalation({ item: number, reason: 'why' })).toEqual(expected);
    expect(parseEscalation({ item: String(number), reason: 'why' })).toEqual(expected);
    expect(parseEscalation({ item: id, reason: 'why' })).toEqual(expected);
  });

  it('trims the reason', () => {
    expect(parseEscalation({ item: 2, reason: '  touches auth  ' })).toMatchObject({ reason: 'touches auth' });
  });

  it('refuses an item given without a reason and a reason given without an item', () => {
    expect(parseEscalation({ item: 2 })).toEqual({ kind: 'invalid', fault: 'escalation_unpaired' });
    expect(parseEscalation({ reason: 'why' })).toEqual({ kind: 'invalid', fault: 'escalation_unpaired' });
  });

  it.each([[0], [7], [1.5], ['seven'], [''], ['2.5']])('refuses item %j', (item) => {
    expect(parseEscalation({ item, reason: 'why' })).toEqual({ kind: 'invalid', fault: 'escalation_item_invalid' });
  });

  it('refuses an empty, multi-line or oversized reason, counting UTF-8 bytes', () => {
    const invalid = { kind: 'invalid', fault: 'escalation_reason_invalid' };

    expect(parseEscalation({ item: 2, reason: '   ' })).toEqual(invalid);
    expect(parseEscalation({ item: 2, reason: 'a\nb' })).toEqual(invalid);
    expect(parseEscalation({ item: 2, reason: 'a\rb' })).toEqual(invalid);
    expect(parseEscalation({ item: 2, reason: 'x'.repeat(501) })).toEqual(invalid);
    expect(parseEscalation({ item: 2, reason: 'é'.repeat(251) })).toEqual(invalid);
    expect(parseEscalation({ item: 2, reason: 'x'.repeat(500) })).toMatchObject({ kind: 'escalated' });
    expect(parseEscalation({ item: 2, reason: 'é'.repeat(250) })).toMatchObject({ kind: 'escalated' });
  });
});
