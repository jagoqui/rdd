import type { CaptureRecord } from '#review-capture/domain/capture-record/capture-record.model.ts';

export const createCaptureRecord = (overrides: Partial<CaptureRecord> = {}): CaptureRecord => ({
  revision: 'sha256:rev',
  phaseRevision: 'sha256:phase',
  lineage: 'review-0123456789abcdef',
  status: 'reviewing',
  target: {
    kind: 'current-changes',
    baseTree: 'b'.repeat(40),
    candidateTree: 'c'.repeat(40),
    identity: `sha256:${'d'.repeat(64)}`,
    pathsDigest: `sha256:${'e'.repeat(64)}`,
  },
  lenses: ['risk', 'reliability'],
  capture: { phaseEpoch: 0, admittedRoles: [], fixFindingIds: [], validatorAttempts: [], unachievable: [] },
  correctionBudget: 4,
  changedLines: 8,
  ...overrides,
});
