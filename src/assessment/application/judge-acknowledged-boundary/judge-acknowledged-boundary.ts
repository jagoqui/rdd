import { classifyChanges } from '#assessment/application/assess-candidate/classify-changes/classify-changes.ts';
import { findAcknowledgedBoundary } from '#assessment/application/find-acknowledged-boundary/find-acknowledged-boundary.ts';
import { ANCESTOR_WINDOW } from '#assessment/application/judge-acknowledged-boundary/judge-acknowledged-boundary.constants.ts';
import type { BoundarySuppression } from '#assessment/application/judge-acknowledged-boundary/judge-acknowledged-boundary.model.ts';
import type { BoundaryHistory } from '#assessment/application/ports/boundary-history.port.ts';
import type { ResolvedCandidate } from '#assessment/application/ports/candidate-source.port.ts';
import type { TreeObjectReader } from '#assessment/application/ports/tree-object-reader.port.ts';
import { readCandidateChanges } from '#assessment/application/read-candidate-changes/read-candidate-changes.ts';

interface JudgePorts {
  readonly objects: TreeObjectReader;
  readonly history: BoundaryHistory;
}

interface JudgeInput {
  readonly candidate: ResolvedCandidate;
  readonly committedOnly: boolean;
}

const judgeDelta = async (
  objects: TreeObjectReader,
  boundaryTree: string,
  candidateTree: string,
): Promise<BoundarySuppression | undefined> => {
  const delta = await readCandidateChanges(objects, boundaryTree, candidateTree);
  if (delta.length === 0) {
    return 'boundary_reaches_head';
  }
  return (await classifyChanges(delta)).risk === 'passive' ? 'passive_delta' : undefined;
};

const judge = async (ports: JudgePorts, candidate: ResolvedCandidate): Promise<BoundarySuppression | undefined> => {
  const boundary = await findAcknowledgedBoundary(
    ports,
    candidate.baseTree,
    await ports.history.ancestorTrees(ANCESTOR_WINDOW),
  );
  return boundary === undefined ? undefined : judgeDelta(ports.objects, boundary, candidate.candidateTree);
};

// RF-A4: it only withholds a fresh offer, so every fault keeps the offer (fail open) and a non-passive delta
// keeps the full explicit range (the base is never advanced).
export const judgeAcknowledgedBoundary = async (
  ports: JudgePorts,
  { candidate, committedOnly }: JudgeInput,
): Promise<BoundarySuppression | undefined> =>
  candidate.kind === 'base-diff' && committedOnly ? judge(ports, candidate).catch(() => undefined) : undefined;
