import type {
  StartOutcome,
  StartRequest,
  SuccessorOutcome,
} from '#review-state/application/ports/review-state-store.port.ts';
import type { ReviewRecord } from '#review-state/domain/review-state/review-state.model.ts';

interface SuccessorDependencies {
  readonly load: (lineage: string) => Promise<ReviewRecord | undefined>;
  readonly loadAll: () => Promise<ReadonlyArray<ReviewRecord>>;
  readonly start: (request: StartRequest) => Promise<StartOutcome>;
}

// Runs under the store lock. Never writes the predecessor: the only record written is the successor's.
export const createSuccessor = async (
  { load, loadAll, start }: SuccessorDependencies,
  request: StartRequest,
  expectedRevision: string,
): Promise<SuccessorOutcome> => {
  const { recovery } = request;
  if (recovery === undefined) {
    throw new Error(`A successor of ${request.lineage} needs recovery provenance`);
  }
  // An exact repeat converges on the stored successor whatever became of the predecessor since.
  if ((await load(request.lineage)) !== undefined) {
    return start(request);
  }
  const predecessor = await load(recovery.predecessorLineage);
  if (predecessor === undefined) {
    return { kind: 'predecessor_missing' };
  }
  if (predecessor.revision !== expectedRevision) {
    return { kind: 'predecessor_stale', revision: predecessor.revision };
  }
  const first = (await loadAll()).find(
    ({ state }) => state.recovery?.predecessorLineage === recovery.predecessorLineage,
  );
  return first === undefined ? start(request) : { kind: 'already_recovered', lineage: first.state.lineage };
};
