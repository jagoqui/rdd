import { promises as fsp } from 'node:fs';
import { breakMarkerPath } from '#review-state/infrastructure/lock-break/break-marker-path/break-marker-path.ts';
import type {
  BreakClaim,
  BreakRequest,
} from '#review-state/infrastructure/lock-break/break-stale-lock/break-stale-lock.model.ts';
import { createExclusiveFile } from '#review-state/infrastructure/lock-break/create-exclusive-file/create-exclusive-file.ts';
import { readDeadOwnerText } from '#review-state/infrastructure/lock-owner/read-dead-owner-text/read-dead-owner-text.ts';
import { RETRYING_REMOVE } from '#shared/infrastructure/windows-fs/windows-fs.ts';

const claimBreakRights = async (
  request: BreakRequest,
  staleText: string,
  abandoned: ReadonlyArray<string>,
): Promise<BreakClaim | undefined> => {
  const marker = breakMarkerPath(request.lockPath, staleText, abandoned.length);
  if (await createExclusiveFile(marker, request.claimText)) {
    return { marker, abandoned };
  }
  const markerIsAbandoned = (await readDeadOwnerText(marker, request.clock)) !== undefined;
  return markerIsAbandoned ? claimBreakRights(request, staleText, [...abandoned, marker]) : undefined;
};

const removeIfUnchanged = async ({ lockPath, clock }: BreakRequest, staleText: string): Promise<boolean> => {
  if ((await readDeadOwnerText(lockPath, clock)) !== staleText) {
    return false;
  }
  await fsp.rm(lockPath, RETRYING_REMOVE);
  return true;
};

export const breakStaleLock = async (request: BreakRequest): Promise<boolean> => {
  const staleText = await readDeadOwnerText(request.lockPath, request.clock);
  if (staleText === undefined) {
    return false;
  }
  const claim = await claimBreakRights(request, staleText, []);
  if (claim === undefined) {
    return false;
  }
  let removed = false;
  try {
    removed = await removeIfUnchanged(request, staleText);
  } finally {
    const markers = removed ? [claim.marker, ...claim.abandoned] : [claim.marker];
    await Promise.all(markers.map((marker) => fsp.rm(marker, RETRYING_REMOVE)));
  }
  return removed;
};
