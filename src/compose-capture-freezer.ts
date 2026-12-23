import { loadFileChanges } from '#review-capture/application/context/load-file-changes/load-file-changes.ts';
import type { CorrectionFreezer } from '#review-capture/application/ports/correction-freezer.port.ts';
import type { TreeReader } from '#review-capture/application/ports/tree-reader.port.ts';
import { countChangedLines } from '#review-capture/domain/correction/count-changed-lines/count-changed-lines.ts';
import { freezeFixDiff } from '#snapshot/application/freeze-fix-diff/freeze-fix-diff.use-case.ts';
import type { FreezePorts } from '#snapshot/application/ports/freeze-ports.port.ts';

const UNAVAILABLE_REASON = 'corrected_candidate_unavailable';

export const createCorrectionFreezer = (
  ports: FreezePorts,
  worktree: string,
  trees: TreeReader,
): CorrectionFreezer => ({
  freeze: async ({ previousTarget }) => {
    try {
      const projection = previousTarget.projection;
      const frozen = await freezeFixDiff(ports, {
        worktree,
        baseTree: previousTarget.candidateTree,
        ...(projection === undefined ? {} : { projection }),
      });
      const target = {
        kind: 'fix-diff' as const,
        ...(frozen.projection === undefined ? {} : { projection: frozen.projection }),
        baseTree: frozen.baseTree,
        candidateTree: frozen.candidateTree,
        identity: frozen.identity,
        pathsDigest: frozen.pathsDigest,
      };
      const changes = await loadFileChanges({ trees }, target);
      const changedLines = countChangedLines(changes.map(({ diff }) => diff));
      return changedLines === undefined
        ? { kind: 'unavailable', reason: UNAVAILABLE_REASON }
        : { kind: 'frozen', target, changedPaths: frozen.paths, changedLines };
    } catch {
      return { kind: 'unavailable', reason: UNAVAILABLE_REASON };
    }
  },
});
