import type { ObjectDatabase } from '#snapshot/application/ports/object-database.port.ts';

export interface TreeDiffSource {
  readonly objects: Pick<ObjectDatabase, 'readTree'>;
  readonly built: ReadonlyMap<string, Uint8Array>;
}

export interface TreeDiff {
  readonly changed: Array<string>;
  readonly treesToWrite: Set<string>;
}
