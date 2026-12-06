import fc from 'fast-check';

import { gatherStats } from '#snapshot/domain/eol/gather-stats/gather-stats.ts';

describe('gatherStats', () => {
  it('counts line endings and printable, non-printable and NUL bytes like git', () => {
    const data = new Uint8Array([0x61, 0x0d, 0x0a, 0x0d, 0x62, 0x0a, 0x00, 0x01, 0x7f, 0x09, 0x1b]);

    expect(gatherStats(data)).toEqual({ nul: 1, lonecr: 1, lonelf: 1, crlf: 1, printable: 4, nonprintable: 3 });
  });

  it('does not count a trailing EOF mark (0x1a) as non-printable', () => {
    expect(gatherStats(new Uint8Array([0x61, 0x1a])).nonprintable).toBe(0);
    expect(gatherStats(new Uint8Array([0x1a, 0x61])).nonprintable).toBe(1);
  });

  it('counts nothing for empty data', () => {
    expect(gatherStats(new Uint8Array())).toEqual({
      nul: 0,
      lonecr: 0,
      lonelf: 0,
      crlf: 0,
      printable: 0,
      nonprintable: 0,
    });
  });

  it('accounts for every byte exactly once', () => {
    fc.assert(
      fc.property(fc.uint8Array(), (data) => {
        const stats = gatherStats(data);
        const eofAdjustment = data.at(-1) === 0x1a ? 1 : 0;
        const counted =
          stats.printable + stats.nonprintable + eofAdjustment + stats.lonecr + stats.lonelf + 2 * stats.crlf;

        expect(counted).toBe(data.length);
      }),
    );
  });
});
