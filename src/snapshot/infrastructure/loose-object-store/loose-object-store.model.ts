import type { ObjectType, StoredObject } from '#snapshot/domain/git-object/git-object.model.ts';

export interface LooseObjectStore {
  readonly read: (oid: string) => Promise<StoredObject | undefined>;
  readonly write: (type: ObjectType, content: Uint8Array, oid: string) => Promise<boolean>;
}
