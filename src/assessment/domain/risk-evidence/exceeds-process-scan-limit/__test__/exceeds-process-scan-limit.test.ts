import { PROCESS_SCAN_BYTE_LIMIT } from '#assessment/domain/risk-evidence/detect-process-boundary/detect-process-boundary.constants.ts';
import { exceedsProcessScanLimit } from '#assessment/domain/risk-evidence/exceeds-process-scan-limit/exceeds-process-scan-limit.ts';

describe('exceedsProcessScanLimit', () => {
  it('fixes the limit at 8 MiB', () => {
    expect(PROCESS_SCAN_BYTE_LIMIT).toBe(8 * 1024 * 1024);
  });

  it.each([
    [0, false],
    [PROCESS_SCAN_BYTE_LIMIT - 1, false],
    [PROCESS_SCAN_BYTE_LIMIT, false],
    [PROCESS_SCAN_BYTE_LIMIT + 1, true],
    [Number.MAX_SAFE_INTEGER, true],
  ])('answers %d bytes with %s', (totalBytes, expected) => {
    expect(exceedsProcessScanLimit(totalBytes)).toBe(expected);
  });
});
