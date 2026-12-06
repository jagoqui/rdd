import { hasOversizedLine } from '#assessment/domain/passive-content/has-oversized-line/has-oversized-line.ts';
import { MAX_MDX_LINE_BYTES } from '#assessment/domain/passive-content/passive-content.constants.ts';

const line = (length: number): Uint8Array => new Uint8Array(length).fill(0x61);
const joined = (...lines: ReadonlyArray<Uint8Array>): Uint8Array =>
  Uint8Array.from(lines.flatMap((entry) => [...entry, 0x0a]));

describe('hasOversizedLine', () => {
  it('accepts an empty document', () => {
    expect(hasOversizedLine(new Uint8Array())).toBe(false);
  });

  it('accepts lines up to the limit', () => {
    expect(hasOversizedLine(joined(line(3), line(MAX_MDX_LINE_BYTES)))).toBe(false);
  });

  it('refuses a line past the limit among short ones', () => {
    expect(hasOversizedLine(joined(line(3), line(MAX_MDX_LINE_BYTES + 1), line(2)))).toBe(true);
  });

  it('refuses an unterminated last line past the limit', () => {
    expect(hasOversizedLine(line(MAX_MDX_LINE_BYTES + 1))).toBe(true);
  });
});
