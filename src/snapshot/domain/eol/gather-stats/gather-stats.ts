import {
  CARRIAGE_RETURN,
  DELETE,
  END_OF_FILE_MARK,
  FIRST_PRINTABLE,
  LINE_FEED,
  PRINTABLE_CONTROLS,
} from '#snapshot/domain/eol/eol.constants.ts';
import type { TextStats } from '#snapshot/domain/eol/eol.model.ts';

const countOtherByte = (stats: TextStats, byte: number): void => {
  if (byte === LINE_FEED) {
    stats.lonelf += 1;
    return;
  }
  const isControl = byte < FIRST_PRINTABLE && !PRINTABLE_CONTROLS.has(byte);
  if (byte === DELETE || isControl) {
    stats.nonprintable += 1;
    stats.nul += byte === 0 ? 1 : 0;
  } else {
    stats.printable += 1;
  }
};

// git convert.c gather_stats: a CR is counted with the byte that follows it, as CRLF or as a lone CR.
export const gatherStats = (data: Uint8Array): TextStats => {
  const stats: TextStats = { nul: 0, lonecr: 0, lonelf: 0, crlf: 0, printable: 0, nonprintable: 0 };
  let pendingCarriageReturn = false;
  for (const byte of data) {
    const completesCrlf: boolean = pendingCarriageReturn && byte === LINE_FEED;
    stats.crlf += completesCrlf ? 1 : 0;
    stats.lonecr += pendingCarriageReturn && !completesCrlf ? 1 : 0;
    pendingCarriageReturn = byte === CARRIAGE_RETURN && !completesCrlf;
    if (!(completesCrlf || pendingCarriageReturn)) {
      countOtherByte(stats, byte);
    }
  }
  stats.lonecr += pendingCarriageReturn ? 1 : 0;
  if (data.at(-1) === END_OF_FILE_MARK) {
    stats.nonprintable -= 1;
  }
  return stats;
};
