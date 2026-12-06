import { isValidLineageId } from '#review-state/domain/lineage-id/is-valid-lineage-id/is-valid-lineage-id.ts';

describe('isValidLineageId', () => {
  it.each(['review-0123456789abcdef', 'a', 'a-b-c', '9-9', 'x'.repeat(128)])('accepts %s', (value) => {
    expect(isValidLineageId(value)).toBe(true);
  });

  it.each(['', 'Review', '-a', 'a-', 'a--b', 'a_b', 'a b', 'x'.repeat(129), 'a\nb', 'é'])('rejects %j', (value) => {
    expect(isValidLineageId(value)).toBe(false);
  });

  it('measures the limit in bytes, not characters', () => {
    expect(isValidLineageId('a'.repeat(127))).toBe(true);
    expect(isValidLineageId(`${'a'.repeat(100)}é`)).toBe(false);
  });
});
