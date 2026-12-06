import type { ObjectType, StoredObject, TreeEntry } from '#snapshot/domain/git-object/git-object.model.ts';

export interface ObjectDatabase {
  readonly read: (oid: string) => Promise<StoredObject>;
  readonly readTree: (oid: string) => Promise<Array<TreeEntry>>;
  readonly resolveRef: (gitDir: string, ref: string) => Promise<string | undefined>;
  readonly write: (type: ObjectType, content: Uint8Array, oid: string) => Promise<boolean>;
}
