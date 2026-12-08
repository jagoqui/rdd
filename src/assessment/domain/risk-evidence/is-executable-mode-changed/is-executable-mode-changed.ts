import { EXECUTE_BITS } from '#assessment/domain/risk-evidence/risk-evidence.constants.ts';

const executeBitsOf = (mode: number | undefined): number => (mode ?? 0) & EXECUTE_BITS;

export const isExecutableModeChanged = (oldMode: number | undefined, newMode: number | undefined): boolean =>
  executeBitsOf(oldMode) !== executeBitsOf(newMode);
