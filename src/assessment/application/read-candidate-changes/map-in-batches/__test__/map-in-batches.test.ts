import { mapInBatches } from '#assessment/application/read-candidate-changes/map-in-batches/map-in-batches.ts';

describe('mapInBatches', () => {
  it('returns no results for no items', async () => {
    await expect(mapInBatches([], 2, async (item: number) => item)).resolves.toEqual([]);
  });

  it('keeps the input order and never runs more than a batch at once', async () => {
    let running = 0;
    let peak = 0;
    const map = async (item: number): Promise<number> => {
      running += 1;
      peak = Math.max(peak, running);
      await Promise.resolve();
      running -= 1;
      return item * 2;
    };

    const results = await mapInBatches([1, 2, 3, 4, 5], 2, map);

    expect(results).toEqual([2, 4, 6, 8, 10]);
    expect(peak).toBe(2);
  });
});
