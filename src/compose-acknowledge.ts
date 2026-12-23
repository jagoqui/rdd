import { join } from 'node:path';

import type { TreeObjectReader } from '#assessment/application/ports/tree-object-reader.port.ts';
import { listChangedEntries } from '#assessment/application/read-candidate-changes/list-changed-entries/list-changed-entries.ts';
import { createTerminalConsumptionRecorder } from '#assessment/infrastructure/terminal-consumption-recorder/terminal-consumption-recorder.adapter.ts';
import { createTreeObjectReader } from '#assessment/infrastructure/tree-object-reader/tree-object-reader.adapter.ts';
import type { ReviewPortsOptions } from '#compose.model.ts';
import { canonicalWorktreePath } from '#compose-assessment.ts';
import { overlayIdentity } from '#compose-boundary-history.ts';
import { createStateStore } from '#compose-state-store.ts';
import type {
  AcknowledgePorts,
  CorrectedCandidateReader,
} from '#review-acknowledge/application/ports/acknowledge-ports.port.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import { freezeFixDiff } from '#snapshot/application/freeze-fix-diff/freeze-fix-diff.use-case.ts';
import type { FreezePorts } from '#snapshot/application/ports/freeze-ports.port.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

const changedPaths = async (reader: TreeObjectReader, baseTree: string, candidateTree: string) =>
  (await listChangedEntries(reader, baseTree, candidateTree, '')).map(({ path }) => path);

// Maps the frozen fix-diff to the identity `status` and `assess` compute for the same corrected candidate, read the way
// the lineage was frozen: a staged lineage from the index, an overlay lineage as an overlay over its original base, any
// other from the worktree. A worktree that moved on since the correction is not the corrected candidate: no identity.
const createCorrectedCandidateReader = (ports: FreezePorts, reader: TreeObjectReader): CorrectedCandidateReader => ({
  currentIdentity: async ({ worktree, baseTree, snapshot, projection, overlayBase }) => {
    try {
      const freezeRequest = { worktree, ...(projection === undefined ? {} : { projection }) };
      const fixDiff = await freezeFixDiff(ports, { ...freezeRequest, baseTree });
      const current = await freezeCurrentChanges(ports, freezeRequest);
      if (fixDiff.identity !== snapshot || fixDiff.candidateTree !== current.candidateTree) {
        return undefined;
      }
      return overlayBase === undefined
        ? current.identity
        : overlayIdentity({
            baseTree: overlayBase,
            candidateTree: current.candidateTree,
            paths: await changedPaths(reader, overlayBase, current.candidateTree),
          }).identity;
    } catch {
      return undefined;
    }
  },
});

// Composition root for the burn: it joins the review-state store with the terminal consumption facts `assess` reads.
export const createAcknowledgePorts = async (requested: ReviewPortsOptions): Promise<AcknowledgePorts> => {
  const worktree = await canonicalWorktreePath(requested.worktree);
  const repository = createRepositoryPorts({ fs: requested.fs });
  const layout = await repository.layoutReader.discover(worktree, []);
  const reviewTransactionsDir = join(layout.commonDir, DEFAULT_NAMESPACE, 'review-transactions');
  return {
    store: createStateStore({ ...requested, worktree }, reviewTransactionsDir),
    consumption: createTerminalConsumptionRecorder({
      fs: requested.fs,
      reviewTransactionsDir,
    }),
    corrected: createCorrectedCandidateReader(
      repository,
      createTreeObjectReader(repository.openObjectDatabase(layout.commonDir, DEFAULT_NAMESPACE)),
    ),
  };
};
