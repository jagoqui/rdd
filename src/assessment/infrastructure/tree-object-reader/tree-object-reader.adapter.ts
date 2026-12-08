import type { TreeObjectReader } from '#assessment/application/ports/tree-object-reader.port.ts';
import type { GitObjectSource } from '#assessment/infrastructure/tree-object-reader/tree-object-reader.model.ts';

export const createTreeObjectReader = (source: GitObjectSource): TreeObjectReader => ({
  readTree: (oid) => source.readTree(oid),
  readBlob: async (oid) => (await source.read(oid)).content,
});
