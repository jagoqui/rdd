import type { AppliedEscalation, RiskLevel } from '#assessment/domain/assessment/assessment.model.ts';
import type { EscalationParse } from '#assessment/domain/escalation/escalation.model.ts';
import type { RiskReason } from '#assessment/domain/risk-reason/risk-reason.model.ts';

interface Evidence {
  readonly risk: RiskLevel;
  readonly reasons: ReadonlyArray<RiskReason>;
}

interface EscalatedEvidence extends Evidence {
  readonly escalation?: AppliedEscalation;
}

const AGENT_ESCALATION: RiskReason = { code: 'agent_escalation', signal: 'agent_escalation' };

// RF-A3: an escalation only raises the level, and it never lowers one that is already high.
export const applyEscalation = (
  evidence: Evidence,
  parsed: Exclude<EscalationParse, { kind: 'invalid' }>,
): EscalatedEvidence =>
  parsed.kind === 'none'
    ? evidence
    : {
        risk: 'high',
        reasons: [AGENT_ESCALATION, ...evidence.reasons],
        escalation: { item: parsed.item, reason: parsed.reason },
      };
