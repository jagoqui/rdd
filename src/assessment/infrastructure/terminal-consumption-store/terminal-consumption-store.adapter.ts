import { join } from 'node:path';

import type { ConsumptionStore } from '#assessment/application/ports/consumption-store.port.ts';
import { TerminalConsumptionError } from '#assessment/domain/terminal-consumption-error/terminal-consumption.error.ts';
import {
  repositoryKey,
  terminalFactPath,
} from '#assessment/infrastructure/terminal-consumption-fact/terminal-consumption-fact.ts';
import {
  LINEAGE_ID,
  MAX_FACT_BYTES,
  MAX_LINEAGE_BYTES,
  TERMINAL_CONSUMPTION_SCHEMA,
} from '#assessment/infrastructure/terminal-consumption-store/terminal-consumption-store.constants.ts';
import type {
  TerminalConsumptionStoreOptions,
  TerminalFact,
} from '#assessment/infrastructure/terminal-consumption-store/terminal-consumption-store.model.ts';

const decoder = new TextDecoder();

const parseJson = (bytes: Uint8Array): unknown => {
  try {
    return JSON.parse(decoder.decode(bytes));
  } catch {
    return undefined;
  }
};

const parseFact = (bytes: Uint8Array): TerminalFact | undefined => {
  const value = parseJson(bytes);
  if (typeof value !== 'object' || value === null) {
    return undefined;
  }
  if (!('schema' in value && 'repository' in value && 'target' in value && 'lineage' in value)) {
    return undefined;
  }
  const { schema, repository, target, lineage } = value;
  const isValid =
    schema === TERMINAL_CONSUMPTION_SCHEMA &&
    typeof repository === 'string' &&
    typeof target === 'string' &&
    typeof lineage === 'string' &&
    lineage.length <= MAX_LINEAGE_BYTES &&
    LINEAGE_ID.test(lineage);
  return isValid ? { repository, target, lineage } : undefined;
};

// Reads the dedup fact the burn leaves behind (PRD §10, gap C1): the target was consumed once its lineage is gone.
export const createTerminalConsumptionStore = ({
  fs,
  reviewTransactionsDir,
  repositoryRoot,
}: TerminalConsumptionStoreOptions): ConsumptionStore => {
  const repository = repositoryKey(repositoryRoot);
  return {
    isConsumed: async (identity) => {
      const path = terminalFactPath(reviewTransactionsDir, repository, identity);
      const stat = await fs.lstat(path);
      if (stat === undefined) {
        return false;
      }
      if (stat.kind !== 'file' || stat.size > MAX_FACT_BYTES) {
        throw new TerminalConsumptionError(`${path} is not a regular terminal consumption fact`);
      }
      const fact = parseFact(await fs.readFile(path));
      if (fact?.repository !== repository || fact.target !== identity) {
        throw new TerminalConsumptionError(`${path} does not bind this repository and target`);
      }
      return (await fs.lstat(join(reviewTransactionsDir, 'v2', fact.lineage))) === undefined;
    },
  };
};
