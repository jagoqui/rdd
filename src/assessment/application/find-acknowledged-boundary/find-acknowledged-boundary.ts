import type { BoundaryHistory } from '#assessment/application/ports/boundary-history.port.ts';
import type { TreeObjectReader } from '#assessment/application/ports/tree-object-reader.port.ts';
import { listChangedEntries } from '#assessment/application/read-candidate-changes/list-changed-entries/list-changed-entries.ts';

interface BoundaryPorts {
  readonly objects: TreeObjectReader;
  readonly history: BoundaryHistory;
}

const isAcknowledged = async (ports: BoundaryPorts, baseTree: string, candidateTree: string): Promise<boolean> => {
  const changed = await listChangedEntries(ports.objects, baseTree, candidateTree, '');
  return ports.history.isRangeConsumed({ baseTree, candidateTree, paths: changed.map(({ path }) => path) });
};

// A later slice may START from any reached boundary (A..B, A..C, B..E), so every reached tree is a possible base.
const isReachedFrom = async (ports: BoundaryPorts, reached: ReadonlyArray<string>, tree: string): Promise<boolean> => {
  for (const base of reached.toReversed()) {
    if (base !== tree && (await isAcknowledged(ports, base, tree))) {
      return true;
    }
  }
  return false;
};

// Walks HEAD's ancestors from the candidate's base tree forward. `ancestorTrees` is newest first; a base older than
// the window still starts the walk by its tree. The boundary is the reached tree nearest HEAD, never the base itself.
export const findAcknowledgedBoundary = async (
  ports: BoundaryPorts,
  baseTree: string,
  ancestorTrees: ReadonlyArray<string>,
): Promise<string | undefined> => {
  const found = ancestorTrees.indexOf(baseTree);
  const reached = [baseTree];
  for (const tree of ancestorTrees.slice(0, found < 0 ? ancestorTrees.length : found).toReversed()) {
    if (tree !== reached.at(-1) && (await isReachedFrom(ports, reached, tree))) {
      reached.push(tree);
    }
  }
  return reached.length > 1 ? reached.at(-1) : undefined;
};
