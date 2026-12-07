import {
  createAssessment,
  createReviewerBackend,
  LINEAGE,
  TOKEN,
} from '#review-start/application/__test__/review-start-ports.harness.ts';
import { buildRecordRequest } from '#review-start/application/build-record-request/build-record-request.ts';
import { correctionBudget } from '#review-start/domain/correction-budget/correction-budget/correction-budget.ts';

vi.mock('#review-start/domain/correction-budget/correction-budget/correction-budget.ts');

const base = {
  worktree: '/repo',
  lineage: LINEAGE,
  assessment: createAssessment(),
  choice: { lenses: ['reliability'] as const },
};

describe('buildRecordRequest', () => {
  beforeEach(() => {
    vi.mocked(correctionBudget).mockReturnValue(7);
  });

  it('freezes a reviewing record bound to the candidate with the relay channel', () => {
    const request = buildRecordRequest({ ...base, closure: { status: 'reviewing', consentChannel: 'relay' } });

    expect(request).toEqual({
      lineage: LINEAGE,
      status: 'reviewing',
      worktree: '/repo',
      target: base.assessment.candidate,
      tier: 'medium',
      lenses: ['reliability'],
      correctionBudget: 7,
      changedLines: 10,
      consentChannel: 'relay',
    });
    expect(correctionBudget).toHaveBeenCalledWith(10);
  });

  it('freezes an approved record with the acknowledgement token and no consent', () => {
    const request = buildRecordRequest({
      ...base,
      assessment: createAssessment({ risk: 'passive' }),
      choice: { lenses: [] },
      closure: { status: 'approved', consentChannel: 'none', acknowledgementToken: TOKEN },
    });

    expect(request).toMatchObject({
      status: 'approved',
      tier: 'passive',
      lenses: [],
      consentChannel: 'none',
      acknowledgementToken: TOKEN,
    });
  });

  it('carries the lens reason, the escalation and the agent when present', () => {
    const escalation = { item: 2, id: 'security', reason: 'guard' };
    const request = buildRecordRequest({
      ...base,
      assessment: createAssessment({ risk: 'high', escalation }),
      choice: { lenses: ['risk'], lensesReason: 'auth path' },
      closure: { status: 'reviewing', consentChannel: 'relay' },
      agent: 'claude-code',
    });

    expect(request).toMatchObject({ lensesReason: 'auth path', escalation, agent: 'claude-code' });
  });

  it('freezes the reviewer backend when one is given and leaves it out otherwise', () => {
    const reviewer = createReviewerBackend();
    const closure = { status: 'reviewing', consentChannel: 'relay' } as const;

    expect(buildRecordRequest({ ...base, closure, reviewer })).toMatchObject({ reviewer });
    expect(buildRecordRequest({ ...base, closure })).not.toHaveProperty('reviewer');
  });
});
