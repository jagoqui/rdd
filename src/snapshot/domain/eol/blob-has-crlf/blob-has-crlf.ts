import { CARRIAGE_RETURN } from '#snapshot/domain/eol/eol.constants.ts';
import { gatherStats } from '#snapshot/domain/eol/gather-stats/gather-stats.ts';
import { isBinary } from '#snapshot/domain/eol/is-binary/is-binary.ts';

// git convert.c has_crlf_in_index, applied to the index blob of the same path.
export const blobHasCrlf = (blob: Uint8Array): boolean => {
  if (!blob.includes(CARRIAGE_RETURN)) {
    return false;
  }
  const stats = gatherStats(blob);
  return !isBinary(stats) && stats.crlf > 0;
};
