export type ObjectType = 'blob' | 'tree' | 'commit' | 'tag';

export interface TreeEntry {
  readonly name: string;
  readonly mode: number;
  readonly oid: string;
}

export interface StoredObject {
  readonly type: ObjectType;
  readonly content: Uint8Array;
}
