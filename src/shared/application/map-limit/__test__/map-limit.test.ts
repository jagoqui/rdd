import { mapLimit } from '#shared/application/map-limit/map-limit.ts';

describe('mapLimit', () => {
  it('keeps the input order even when items finish out of order', async () => {
    const delays = [30, 5, 15, 0];
    const run = async (delay: number): Promise<number> => {
      await new Promise((resolve) => setTimeout(resolve, delay));
      return delay * 2;
    };

    await expect(mapLimit(delays, 2, run)).resolves.toEqual([60, 10, 30, 0]);
  });

  it('never runs more than the limit at once', async () => {
    let running = 0;
    let peak = 0;
    const run = async (item: number): Promise<number> => {
      running += 1;
      peak = Math.max(peak, running);
      await Promise.resolve();
      running -= 1;
      return item;
    };

    await mapLimit([1, 2, 3, 4, 5, 6, 7], 3, run);

    expect(peak).toBe(3);
  });

  it('returns an empty list without calling the worker', async () => {
    const run = vi.fn(async (item: number) => item);

    await expect(mapLimit([], 4, run)).resolves.toEqual([]);
    expect(run).not.toHaveBeenCalled();
  });
});
