import { InvalidLineageId } from '#review-state/domain/lineage-id/invalid-lineage-id/invalid-lineage-id.error.ts';

describe('InvalidLineageId', () => {
  it('is a typed error with a stable code and a message naming the lineage', () => {
    const error = new InvalidLineageId('../x');

    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe('invalid_lineage_id');
    expect(error.name).toBe('InvalidLineageId');
    expect(error.message).toBe(
      'lineage id ../x is not a canonical lowercase kebab-case identifier of at most 128 bytes',
    );
  });
});
