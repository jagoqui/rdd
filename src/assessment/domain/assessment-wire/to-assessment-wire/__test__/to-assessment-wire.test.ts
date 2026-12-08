import { Ajv2020 } from 'ajv/dist/2020.js';

import type { Assessment } from '#assessment/domain/assessment/assessment.model.ts';
import schema from '#assessment/domain/assessment-wire/rdd-review-assessment.schema.json' with { type: 'json' };
import { toAssessmentWire } from '#assessment/domain/assessment-wire/to-assessment-wire/to-assessment-wire.ts';

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);
const base: Assessment = {
  risk: 'medium',
  reasons: [{ code: 'executable_change', path: 'src/a.ts' }],
  changedPaths: 1,
  changedLines: 12,
  candidate: { kind: 'current-changes', consumed: false },
  reviewDue: false,
  reviewDueReason: 'under_budget',
};
const check = (value: unknown): boolean => validate(value);

describe('toAssessmentWire', () => {
  it('maps a medium candidate to the snake_case envelope with no next_transition', () => {
    const wire = toAssessmentWire(base, {});

    expect(wire).toEqual({
      schema: 'rdd.review-assessment/v1',
      risk: 'medium',
      reasons: [{ code: 'executable_change', path: 'src/a.ts' }],
      changed_paths: 1,
      changed_lines: 12,
      candidate: { kind: 'current-changes', consumed: false },
      review_due: false,
      review_due_reason: 'under_budget',
    });
    expect(check(wire), JSON.stringify(validate.errors)).toBe(true);
  });

  it('adds the signal detail, the escalation detail and the escalation ids', () => {
    const security = { number: 2, id: 'security', label: 'security' } as const;
    const high: Assessment = {
      ...base,
      risk: 'high',
      reasons: [
        { code: 'agent_escalation', signal: 'agent_escalation' },
        { code: 'hot_path', signal: 'auth', path: 'src/auth/login.ts' },
      ],
      reviewDue: true,
      reviewDueReason: 'high_risk',
      escalation: { item: security, reason: 'touches auth' },
    };

    const wire = toAssessmentWire(high, { agent: 'claude-code' });

    expect(wire.reasons).toEqual([
      { code: 'agent_escalation', detail: 'item 2 (security): touches auth' },
      { code: 'hot_path', path: 'src/auth/login.ts', detail: 'signal: auth' },
    ]);
    expect(wire.escalation).toEqual({ item: 2, id: 'security' });
    expect(wire.next_transition?.arguments.map(({ name }) => name)).toEqual(['contract', 'agent', 'next-transition']);
    expect(check(wire), JSON.stringify(validate.errors)).toBe(true);
  });

  it('reports a base-diff candidate with its base ref echoed into the transition', () => {
    const wire = toAssessmentWire(
      {
        ...base,
        risk: 'high',
        reviewDue: true,
        reviewDueReason: 'high_risk',
        candidate: { kind: 'base-diff', baseRef: 'main', consumed: false },
      },
      { baseRef: 'main' },
    );

    expect(wire.candidate).toEqual({ kind: 'base-diff', base_ref: 'main', consumed: false });
    expect(wire.next_transition?.command).toContain('--base-ref=main --committed-only=true');
    expect(check(wire), JSON.stringify(validate.errors)).toBe(true);
  });

  it('rejects envelopes that break the contract', () => {
    const wire = toAssessmentWire(base, {});

    expect(check({ ...wire, extra: 1 })).toBe(false);
    expect(check({ ...wire, risk: 'low' })).toBe(false);
    expect(check({ ...wire, review_due: true })).toBe(false);
    expect(check({ ...wire, next_transition: { operation: 'review.status', command: 'x', arguments: [] } })).toBe(
      false,
    );
    expect(check({ ...wire, review_due_reason: 'slice_budget_reached' })).toBe(false);
    expect(check({ ...wire, changed_lines: -1 })).toBe(false);
    expect(check({ ...wire, escalation: { item: 7, id: 'security' } })).toBe(false);
  });
});
