import { toLineageField } from '#review-start/domain/start-result/to-lineage-field/to-lineage-field.ts';

describe('toLineageField', () => {
  it('carries a lineage id that matches the wire pattern', () => {
    expect(toLineageField('review-0123456789abcdef')).toEqual({ lineage_id: 'review-0123456789abcdef' });
  });

  it('carries a lineage id of exactly the maximum length', () => {
    expect(toLineageField('a'.repeat(128))).toEqual({ lineage_id: 'a'.repeat(128) });
  });

  it.each([
    ['nothing', undefined],
    ['an empty text', ''],
    ['a path traversal', '../../etc/passwd'],
    ['upper case letters', 'Review-1'],
    ['a trailing separator', 'review-'],
    ['a text beyond the maximum length', 'a'.repeat(129)],
  ])('carries nothing for %s', (_label, lineage) => {
    expect(toLineageField(lineage)).toEqual({});
  });
});
