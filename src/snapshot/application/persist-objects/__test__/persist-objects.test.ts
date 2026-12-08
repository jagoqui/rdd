import { mapLimit } from '#shared/application/map-limit/map-limit.ts';
import { persistObjects } from '#snapshot/application/persist-objects/persist-objects.ts';
import { createObjectDatabaseMock } from '#testing/mocks/object-database.mock.ts';

vi.mock('#shared/application/map-limit/map-limit.ts');

describe('persistObjects', () => {
  it('writes blobs then trees with the given concurrency and counts the new objects', async () => {
    vi.mocked(mapLimit).mockImplementation(async (items, _limit, run) => Promise.all(items.map(run)));
    const objects = createObjectDatabaseMock();
    objects.write.mockResolvedValueOnce(true).mockResolvedValueOnce(false).mockResolvedValueOnce(true);
    const blobs = [
      { oid: 'b1', content: new Uint8Array([1]) },
      { oid: 'b2', content: new Uint8Array([2]) },
    ];
    const trees = [{ oid: 't1', content: new Uint8Array([3]) }];

    await expect(persistObjects(objects, blobs, trees, 8)).resolves.toBe(2);
    expect(vi.mocked(mapLimit).mock.calls.map(([items, limit]) => [items, limit])).toEqual([
      [blobs, 8],
      [trees, 8],
    ]);
    expect(objects.write.mock.calls).toEqual([
      ['blob', blobs[0]?.content, 'b1'],
      ['blob', blobs[1]?.content, 'b2'],
      ['tree', trees[0]?.content, 't1'],
    ]);
  });
});
