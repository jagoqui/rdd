import { applyEscalation } from '#assessment/domain/assessment/apply-escalation/apply-escalation.ts';

const security = { number: 2, id: 'security', label: 'security' } as const;
const escalated = { kind: 'escalated', item: security, reason: 'touches auth' } as const;
const reasons = [{ code: 'hot_path', signal: 'auth', path: 'a' }] as const;

describe('applyEscalation', () => {
  it('leaves the assessment unchanged without an escalation', () => {
    expect(applyEscalation({ risk: 'medium', reasons: [] }, { kind: 'none' })).toEqual({
      risk: 'medium',
      reasons: [],
    });
  });

  it.each(['passive', 'medium', 'high'] as const)('raises %s to high and adds agent_escalation first', (risk) => {
    const result = applyEscalation({ risk, reasons }, escalated);

    expect(result.risk).toBe('high');
    expect(result.reasons).toEqual([{ code: 'agent_escalation', signal: 'agent_escalation' }, ...reasons]);
    expect(result.escalation).toEqual({ item: security, reason: 'touches auth' });
  });
});
