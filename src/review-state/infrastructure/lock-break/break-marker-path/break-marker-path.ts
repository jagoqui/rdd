import { createHash } from 'node:crypto';

export const breakMarkerPath = (lockPath: string, staleText: string, generation: number): string =>
  `${lockPath}.break-${createHash('sha256').update(staleText).digest('hex').slice(0, 16)}.${generation}`;
