import type { ObjectDatabase } from '#snapshot/application/ports/object-database.port.ts';
import type { ObjectType, StoredObject, TreeEntry } from '#snapshot/domain/git-object/git-object.model.ts';

export const createObjectDatabaseMock = () =>
  ({
    read: vi.fn(async (_oid: string): Promise<StoredObject> => ({ type: 'blob', content: new Uint8Array() })),
    readTree: vi.fn(async (_oid: string): Promise<Array<TreeEntry>> => []),
    resolveRef: vi.fn(async (_gitDir: string, _ref: string): Promise<string | undefined> => undefined),
    write: vi.fn(async (_type: ObjectType, _content: Uint8Array, _oid: string): Promise<boolean> => true),
  }) satisfies ObjectDatabase;
