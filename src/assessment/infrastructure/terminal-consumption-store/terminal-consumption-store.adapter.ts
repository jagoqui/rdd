import { createHash } from 'node:crypto';
import { join } from 'node:path';

import type { ConsumptionStore } from '#assessment/application/ports/consumption-store.port.ts';
import { TerminalConsumptionError } from '#assessment/domain/terminal-consumption-error/terminal-consumption.error.ts';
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

const sha256Hex = (text: string): string => createHash('sha256').update(text).digest('hex');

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
  const repository = `sha256:${sha256Hex(repositoryRoot)}`;
  const factPath = (identity: string): string =>
    join(reviewTransactionsDir, 'terminal-consumption', 'v1', `${sha256Hex(`${repository}\n${identity}`)}.json`);
  return {
    isConsumed: async (identity) => {
      const path = factPath(identity);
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
