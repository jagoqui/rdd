import {
  repositoryKey,
  terminalFactPath,
} from '#assessment/infrastructure/terminal-consumption-fact/terminal-consumption-fact.ts';
import type {
  TerminalConsumptionRecorder,
  TerminalConsumptionRecorderOptions,
} from '#assessment/infrastructure/terminal-consumption-recorder/terminal-consumption-recorder.model.ts';
import { TERMINAL_CONSUMPTION_SCHEMA } from '#assessment/infrastructure/terminal-consumption-store/terminal-consumption-store.constants.ts';

const encoder = new TextEncoder();

// Publishes the dedup fact the reader honours only once the lineage directory is gone, so it can precede the burn.
// The fact is keyed by the worktree the lineage was frozen for: that is the root `assess` reads it back with.
export const createTerminalConsumptionRecorder = ({
  fs,
  reviewTransactionsDir,
}: TerminalConsumptionRecorderOptions): TerminalConsumptionRecorder => ({
  record: ({ identity, lineage, worktree }) => {
    const repository = repositoryKey(worktree);
    return fs.writeFileAtomic(
      terminalFactPath(reviewTransactionsDir, repository, identity),
      encoder.encode(JSON.stringify({ schema: TERMINAL_CONSUMPTION_SCHEMA, repository, target: identity, lineage })),
    );
  },
});
