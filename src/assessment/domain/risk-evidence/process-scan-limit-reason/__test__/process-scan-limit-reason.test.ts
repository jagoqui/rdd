import { processScanLimitReason } from '#assessment/domain/risk-evidence/process-scan-limit-reason/process-scan-limit-reason.ts';

describe('processScanLimitReason', () => {
  it('fails closed with a shell_process signal and no path by default', () => {
    expect(processScanLimitReason()).toEqual({ code: 'process_scan_limit', signal: 'shell_process' });
  });

  it('names the path where the limit was crossed', () => {
    expect(processScanLimitReason('tools/big.py')).toEqual({
      code: 'process_scan_limit',
      signal: 'shell_process',
      path: 'tools/big.py',
    });
  });
});
