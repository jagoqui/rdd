import type { RiskReason } from '#assessment/domain/risk-reason/risk-reason.model.ts';

export const processScanLimitReason = (path?: string): RiskReason =>
  path === undefined
    ? { code: 'process_scan_limit', signal: 'shell_process' }
    : { code: 'process_scan_limit', signal: 'shell_process', path };
