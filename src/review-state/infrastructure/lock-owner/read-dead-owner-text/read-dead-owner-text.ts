import { promises as fsp } from 'node:fs';
import { hostname } from 'node:os';

import type { StalenessClock } from '#review-state/infrastructure/file-store-lock/file-store-lock.model.ts';
import { isProcessAlive } from '#review-state/infrastructure/lock-owner/is-process-alive/is-process-alive.ts';
import { parseLockOwner } from '#review-state/infrastructure/lock-owner/parse-lock-owner/parse-lock-owner.ts';

const isOlderThanGrace = async (path: string, { now, graceMs }: StalenessClock): Promise<boolean> => {
  const info = await fsp.stat(path).catch(() => undefined);
  return info !== undefined && now() - info.mtimeMs > graceMs;
};

export const readDeadOwnerText = async (path: string, clock: StalenessClock): Promise<string | undefined> => {
  const text = await fsp.readFile(path, 'utf8').catch(() => undefined);
  if (text === undefined) {
    return undefined;
  }
  const owner = parseLockOwner(text);
  if (owner === undefined) {
    return (await isOlderThanGrace(path, clock)) ? text : undefined;
  }
  return owner.host === hostname() && !isProcessAlive(owner.pid) ? text : undefined;
};
