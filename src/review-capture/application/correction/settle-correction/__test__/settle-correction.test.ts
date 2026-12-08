import { FIX_DIFF_BASE_MISMATCH_REASON } from '#review-capture/application/correction/correction.constants.ts';
import type { SettleCorrectionInput } from '#review-capture/application/correction/correction.model.ts';
import { settleCorrection } from '#review-capture/application/correction/settle-correction/settle-correction.ts';
import type { CorrectionFreezeOutcome } from '#review-capture/application/ports/correction-freezer.port.ts';
import type { CandidateTarget } from '#review-capture/domain/candidate-target/candidate-target.model.ts';
import { evaluateCorrection } from '#review-capture/domain/correction/evaluate-correction/evaluate-correction.ts';
import { fixDeltaHash } from '#review-capture/domain/correction/fix-delta-hash/fix-delta-hash.ts';

vi.mock('#review-capture/domain/correction/evaluate-correction/evaluate-correction.ts');
vi.mock('#review-capture/domain/correction/fix-delta-hash/fix-delta-hash.ts');

const previousTarget: CandidateTarget = {
  kind: 'current-changes',
  baseTree: 'head-tree',
  candidateTree: 'current-candidate',
  identity: 'sha256:previous',
  pathsDigest: 'sha256:previous-paths',
};

const fixTarget: CandidateTarget = {
  kind: 'base-diff',
  baseTree: 'current-candidate',
  candidateTree: 'corrected-tree',
  identity: 'sha256:fix',
  pathsDigest: 'sha256:fix-paths',
};

const input: SettleCorrectionInput = {
  previousTarget,
  originalPaths: ['a.ts', 'b.ts'],
  budget: 8,
  proposedLines: 4,
  fixFindingIds: ['f-1'],
};

const frozen = (
  overrides: Partial<Extract<CorrectionFreezeOutcome, { kind: 'frozen' }>> = {},
): CorrectionFreezeOutcome => ({
  kind: 'frozen',
  target: fixTarget,
  changedPaths: ['a.ts'],
  changedLines: 3,
  ...overrides,
});

const createFreezer = (outcome: CorrectionFreezeOutcome) => ({ freeze: vi.fn(async () => outcome) });

const arrangeWithinBudget = (): void => {
  vi.mocked(fixDeltaHash).mockReturnValue('sha256:fix-delta');
  vi.mocked(evaluateCorrection).mockReturnValue({ outcome: 'within_budget', actualLines: 3 });
};

describe('settleCorrection settled outcomes', () => {
  beforeEach(arrangeWithinBudget);

  it('freezes against the current candidate and evaluates the measured correction against the scope and the budget', async () => {
    const freezer = createFreezer(frozen());

    await settleCorrection({ freezer }, input);

    expect(freezer.freeze).toHaveBeenCalledWith({ previousTarget });
    expect(evaluateCorrection).toHaveBeenCalledWith({
      budget: 8,
      proposedLines: 4,
      actualChangedLines: 3,
      originalPaths: ['a.ts', 'b.ts'],
      correctedPaths: ['a.ts'],
    });
  });

  it('moves a correction within budget to validating with the fix delta hash over the fix identity, paths and findings', async () => {
    const result = await settleCorrection({ freezer: createFreezer(frozen()) }, input);

    expect(fixDeltaHash).toHaveBeenCalledWith({ identity: 'sha256:fix', paths: ['a.ts'], fixFindingIds: ['f-1'] });
    expect(result).toEqual({
      kind: 'settled',
      nextStatus: 'validating',
      evaluation: { outcome: 'within_budget', actualLines: 3 },
      actualLines: 3,
      fixTarget,
      changedPaths: ['a.ts'],
      fixDeltaHash: 'sha256:fix-delta',
    });
  });

  it.each([
    ['over_budget', { outcome: 'over_budget', actualLines: 9, budget: 8 }],
    ['out_of_scope', { outcome: 'out_of_scope', outsidePaths: ['z.ts'] }],
  ] as const)(
    'escalates a %s correction and still records the measured lines and the fix delta hash',
    async (_name, evaluation) => {
      vi.mocked(evaluateCorrection).mockReturnValue(evaluation);

      const result = await settleCorrection({ freezer: createFreezer(frozen({ changedLines: 9 })) }, input);

      expect(result).toEqual({
        kind: 'settled',
        nextStatus: 'escalated',
        evaluation,
        actualLines: 9,
        fixTarget,
        changedPaths: ['a.ts'],
        fixDeltaHash: 'sha256:fix-delta',
      });
    },
  );
});

describe('settleCorrection without a settled correction', () => {
  beforeEach(arrangeWithinBudget);

  it('reports an empty correction without settling or hashing anything', async () => {
    vi.mocked(evaluateCorrection).mockReturnValue({ outcome: 'empty_correction' });

    const result = await settleCorrection(
      { freezer: createFreezer(frozen({ changedPaths: [], changedLines: 0 })) },
      input,
    );

    expect(result).toEqual({ kind: 'empty_correction' });
    expect(fixDeltaHash).not.toHaveBeenCalled();
  });

  it('reports the freezer reason when the corrected worktree cannot be frozen', async () => {
    const result = await settleCorrection(
      { freezer: createFreezer({ kind: 'unavailable', reason: 'worktree_unreadable' }) },
      input,
    );

    expect(result).toEqual({ kind: 'unavailable', reason: 'worktree_unreadable' });
    expect(evaluateCorrection).not.toHaveBeenCalled();
  });

  it('refuses a fix-diff whose base is not the current candidate tree', async () => {
    const headBased = { ...fixTarget, baseTree: 'head-tree' };

    const result = await settleCorrection({ freezer: createFreezer(frozen({ target: headBased })) }, input);

    expect(result).toEqual({ kind: 'unavailable', reason: FIX_DIFF_BASE_MISMATCH_REASON });
    expect(evaluateCorrection).not.toHaveBeenCalled();
    expect(fixDeltaHash).not.toHaveBeenCalled();
  });
});
