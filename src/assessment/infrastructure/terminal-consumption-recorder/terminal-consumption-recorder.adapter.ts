import {
  repositoryKey,
  terminalFactPath,
} from '#assessment/infrastructure/terminal-consumption-fact/terminal-consumption-fact.ts';
import type { TerminalConsumptionRecorder } from '#assessment/infrastructure/terminal-consumption-recorder/terminal-consumption-recorder.model.ts';
import { TERMINAL_CONSUMPTION_SCHEMA } from '#assessment/infrastructure/terminal-consumption-store/terminal-consumption-store.constants.ts';
import type { TerminalConsumptionStoreOptions } from '#assessment/infrastructure/terminal-consumption-store/terminal-consumption-store.model.ts';

const encoder = new TextEncoder();

// Publishes the dedup fact the reader honours only once the lineage directory is gone, so it can precede the burn.
export const createTerminalConsumptionRecorder = ({
  fs,
  reviewTransactionsDir,
  repositoryRoot,
}: TerminalConsumptionStoreOptions): TerminalConsumptionRecorder => {
  const repository = repositoryKey(repositoryRoot);
  return {
    record: ({ identity, lineage }) =>
      fs.writeFileAtomic(
        terminalFactPath(reviewTransactionsDir, repository, identity),
        encoder.encode(JSON.stringify({ schema: TERMINAL_CONSUMPTION_SCHEMA, repository, target: identity, lineage })),
      ),
  };
};
