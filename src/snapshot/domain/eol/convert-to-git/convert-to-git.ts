import { CARRIAGE_RETURN, LINE_FEED } from '#snapshot/domain/eol/eol.constants.ts';
import type { CrlfAction } from '#snapshot/domain/eol/eol.model.ts';
import { gatherStats } from '#snapshot/domain/eol/gather-stats/gather-stats.ts';
import { isBinary } from '#snapshot/domain/eol/is-binary/is-binary.ts';

const stripCarriageReturns = (data: Uint8Array, crlfCount: number, everyCarriageReturn: boolean): Uint8Array => {
  const out = new Uint8Array(data.byteLength - crlfCount);
  let length = 0;
  for (const [index, byte] of data.entries()) {
    const beforeLineFeed = data[index + 1] === LINE_FEED;
    if (byte !== CARRIAGE_RETURN || !(everyCarriageReturn || beforeLineFeed)) {
      out[length] = byte;
      length += 1;
    }
  }
  return out.subarray(0, length);
};

// git convert.c crlf_to_git. Auto-detected text keeps CRLF when the index blob already has it;
// `indexHasCrlf` is consulted lazily, only for auto text that contains CRLF.
export const convertToGit = async (
  data: Uint8Array,
  action: CrlfAction,
  indexHasCrlf: () => Promise<boolean>,
): Promise<Uint8Array> => {
  if (action === 'binary' || data.byteLength === 0) {
    return data;
  }
  const stats = gatherStats(data);
  if (stats.crlf === 0) {
    return data;
  }
  const isAuto = action === 'auto';
  if (isAuto && (isBinary(stats) || (await indexHasCrlf()))) {
    return data;
  }
  return stripCarriageReturns(data, stats.crlf, isAuto);
};
