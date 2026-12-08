import type { StoredObject } from '#snapshot/domain/git-object/git-object.model.ts';

export interface RepositoryObjectReader {
  readonly read: (oid: string) => Promise<StoredObject>;
  readonly resolveRef: (gitDir: string, ref: string) => Promise<string | undefined>;
}
