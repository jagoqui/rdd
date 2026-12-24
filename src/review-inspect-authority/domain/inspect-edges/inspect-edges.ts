import { ABANDON_EXIT, EDGE_PROBLEMS } from '#review-inspect-authority/domain/inspect-edges/inspect-edges.constants.ts';
import type {
  EdgeInspection,
  InspectedRecord,
  InspectedRecovery,
  SanctionedExit,
} from '#review-inspect-authority/domain/inspect-edges/inspect-edges.model.ts';

interface Recovered {
  readonly successor: InspectedRecord;
  readonly recovery: InspectedRecovery;
}

interface Edge extends Recovered {
  readonly problems: Array<string>;
}

const compare = (left: string, right: string): number => (left < right ? -1 : Number(left > right));

const byEdge = (left: Recovered, right: Recovered): number =>
  compare(left.recovery.predecessorLineage, right.recovery.predecessorLineage) ||
  compare(left.recovery.predecessorRevision, right.recovery.predecessorRevision) ||
  compare(left.successor.lineage, right.successor.lineage);

// A recovery of an approved lineage must have moved the scope and an escalated one must have moved the candidate tree
// too; an invalidated lineage may be recovered over the very same target, so it has no scope rule to break.
const reachedSameScope = (predecessor: InspectedRecord, { successor, recovery }: Recovered): boolean => {
  const sameIdentity = successor.targetIdentity === predecessor.targetIdentity;
  if (recovery.disposition === 'invalidated') {
    return false;
  }
  return recovery.disposition === 'escalated'
    ? sameIdentity || successor.candidateTree === predecessor.candidateTree
    : sameIdentity;
};

const problemsOf = (records: ReadonlyMap<string, InspectedRecord>, edge: Recovered): Array<string> => {
  const predecessor = records.get(edge.recovery.predecessorLineage);
  if (predecessor === undefined) {
    return [EDGE_PROBLEMS.missingPredecessor];
  }
  const problems: Array<string> = [];
  if (predecessor.revision !== edge.recovery.predecessorRevision) {
    problems.push(EDGE_PROBLEMS.revisionChanged);
  }
  if (reachedSameScope(predecessor, edge)) {
    problems.push(EDGE_PROBLEMS.targetUnchanged);
  }
  return problems;
};

const markForks = (edges: ReadonlyArray<Edge>): void => {
  const siblings = Map.groupBy(edges, ({ recovery }) => recovery.predecessorLineage);
  for (const group of siblings.values()) {
    if (group.length > 1) {
      for (const { problems } of group) {
        problems.push(EDGE_PROBLEMS.fork);
      }
    }
  }
};

// Follows one edge back through the lineage that created its predecessor and returns the edges walked, ending at the
// first edge already walked in an earlier pass or at the first edge met twice: the tail of the path from there is a cycle.
const walkBack = (
  start: Edge,
  bySuccessor: ReadonlyMap<string, Edge>,
  visited: ReadonlySet<Edge>,
): { readonly path: ReadonlyArray<Edge>; readonly cycle: ReadonlyArray<Edge> } => {
  const path: Array<Edge> = [];
  for (let cursor: Edge | undefined = start; cursor !== undefined && !visited.has(cursor); ) {
    const seen = path.indexOf(cursor);
    if (seen >= 0) {
      return { path, cycle: path.slice(seen) };
    }
    path.push(cursor);
    cursor = bySuccessor.get(cursor.recovery.predecessorLineage);
  }
  return { path, cycle: [] };
};

// Every edge on a loop carries the problem. An edge already walked is never walked again.
const markCycles = (edges: ReadonlyArray<Edge>): void => {
  const bySuccessor = new Map(edges.map((edge) => [edge.successor.lineage, edge]));
  const visited = new Set<Edge>();
  for (const start of edges) {
    const { path, cycle } = walkBack(start, bySuccessor, visited);
    for (const { problems } of cycle) {
      problems.push(EDGE_PROBLEMS.cycle);
    }
    for (const edge of path) {
      visited.add(edge);
    }
  }
};

// Every stored record that names a predecessor is one edge. Forks and cycles are judged over the whole edge set, so an
// edge is valid only when nothing about it, alone or in the graph, is wrong.
export const inspectEdges = (loaded: ReadonlyArray<InspectedRecord>): ReadonlyArray<EdgeInspection> => {
  const records = new Map(loaded.map((record) => [record.lineage, record]));
  const edges: ReadonlyArray<Edge> = loaded
    .flatMap((successor) => (successor.recovery === undefined ? [] : [{ successor, recovery: successor.recovery }]))
    .toSorted(byEdge)
    .map((edge) => ({ ...edge, problems: problemsOf(records, edge) }));
  markForks(edges);
  markCycles(edges);
  return edges.map(({ successor, recovery, problems }) => ({
    predecessor_lineage_id: recovery.predecessorLineage,
    recorded_predecessor_revision: recovery.predecessorRevision,
    observed_predecessor_revision: records.get(recovery.predecessorLineage)?.revision ?? '',
    successor_lineage_id: successor.lineage,
    successor_revision: successor.revision,
    valid: problems.length === 0,
    anomaly_classes: [],
    problems: problems.toSorted(compare),
  }));
};

export const sanctionedExits = (edges: ReadonlyArray<EdgeInspection>): ReadonlyArray<SanctionedExit> =>
  edges
    .filter(({ valid }) => !valid)
    .map(({ successor_lineage_id }) => ({ successor_lineage_id, operation: ABANDON_EXIT }));
