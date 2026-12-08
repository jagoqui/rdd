import { createTreeObjectReader } from '#assessment/infrastructure/tree-object-reader/tree-object-reader.adapter.ts';

describe('createTreeObjectReader', () => {
  it('reads tree entries and blob bytes through the object database', async () => {
    const entries = [{ name: 'a.txt', mode: 0o100644, oid: 'abc' }];
    const content = new Uint8Array([1, 2]);
    const database = {
      read: vi.fn(async () => ({ content })),
      readTree: vi.fn(async () => entries),
    };
    const reader = createTreeObjectReader(database);

    await expect(reader.readTree('tree-oid')).resolves.toBe(entries);
    await expect(reader.readBlob('blob-oid')).resolves.toBe(content);
    expect(database.readTree).toHaveBeenCalledWith('tree-oid');
    expect(database.read).toHaveBeenCalledWith('blob-oid');
  });
});
