import { join } from 'node:path';
import { deflateSync, inflateSync } from 'node:zlib';

import { frameObject } from '#snapshot/domain/git-object/frame-object/frame-object.ts';
import { parseFramedObject } from '#snapshot/domain/git-object/parse-framed-object/parse-framed-object.ts';
import { createLooseObjectStore } from '#snapshot/infrastructure/loose-object-store/loose-object-store.adapter.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#snapshot/domain/git-object/frame-object/frame-object.ts');
vi.mock('#snapshot/domain/git-object/parse-framed-object/parse-framed-object.ts');

const OID = 'ab'.repeat(20);
const LOOSE_PATH = join('/store', 'ab', 'ab'.repeat(19));

describe('createLooseObjectStore', () => {
  it('reads and inflates a loose object from <dir>/<2 hex>/<38 hex>', async () => {
    const framed = new Uint8Array([7, 8]);
    const object = { type: 'blob' as const, content: new Uint8Array([8]) };
    vi.mocked(parseFramedObject).mockReturnValue(object);
    const store = createLooseObjectStore(
      createRepositoryFsMock({ files: { [LOOSE_PATH]: deflateSync(framed) } }),
      '/store',
    );

    await expect(store.read(OID)).resolves.toBe(object);
    expect(parseFramedObject).toHaveBeenCalledWith(Buffer.from(framed));
  });

  it('answers undefined for an object it does not hold', async () => {
    await expect(createLooseObjectStore(createRepositoryFsMock(), '/store').read(OID)).resolves.toBeUndefined();
  });

  it('writes a new object deflated and atomically', async () => {
    vi.mocked(frameObject).mockReturnValue(new Uint8Array([1, 2, 3]));
    const fs = createRepositoryFsMock();

    await expect(createLooseObjectStore(fs, '/store').write('tree', new Uint8Array([9]), OID)).resolves.toBe(true);
    expect(frameObject).toHaveBeenCalledWith('tree', new Uint8Array([9]));
    const [path, data] = fs.writeFileAtomic.mock.calls[0] ?? [];
    expect(path).toBe(LOOSE_PATH);
    expect(inflateSync(data ?? new Uint8Array())).toEqual(Buffer.from([1, 2, 3]));
  });

  it('does not rewrite an object that already exists', async () => {
    const fs = createRepositoryFsMock({ stats: { [LOOSE_PATH]: createFileStat() } });

    await expect(createLooseObjectStore(fs, '/store').write('blob', new Uint8Array(), OID)).resolves.toBe(false);
    expect(fs.writeFileAtomic).not.toHaveBeenCalled();
  });
});
