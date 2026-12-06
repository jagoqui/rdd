import { PROCESS_SCAN_BYTE_LIMIT } from '#assessment/domain/risk-evidence/detect-process-boundary/detect-process-boundary.constants.ts';

export const exceedsProcessScanLimit = (totalBytes: number): boolean => totalBytes > PROCESS_SCAN_BYTE_LIMIT;
