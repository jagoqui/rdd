import type { CorrectionInput } from '#review-capture/domain/correction/correction.model.ts';

export const createCorrectionInput = (overrides: Partial<CorrectionInput> = {}): CorrectionInput => ({
  budget: 10,
  proposedLines: 6,
  actualChangedLines: 6,
  originalPaths: ['src/a.ts', 'src/b.ts'],
  correctedPaths: ['src/a.ts'],
  ...overrides,
});
