import type { ContextPorts } from '#review-capture/application/context/context.model.ts';
import { loadFileChanges } from '#review-capture/application/context/load-file-changes/load-file-changes.ts';
import type { CandidateTarget } from '#review-capture/domain/candidate-target/candidate-target.model.ts';
import { buildChangedLineIndex } from '#review-capture/domain/changed-line/build-changed-line-index/build-changed-line-index.ts';
import type { ChangedLineIndex } from '#review-capture/domain/changed-line/changed-line.model.ts';

export const readChangedLineIndex = async (ports: ContextPorts, target: CandidateTarget): Promise<ChangedLineIndex> =>
  buildChangedLineIndex(await loadFileChanges(ports, target));
