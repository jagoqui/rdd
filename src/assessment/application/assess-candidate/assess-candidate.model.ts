import type { BoundarySuppression } from '#assessment/application/judge-acknowledged-boundary/judge-acknowledged-boundary.model.ts';
import type { BoundaryHistory } from '#assessment/application/ports/boundary-history.port.ts';
import type { CandidateRefusal, CandidateSource } from '#assessment/application/ports/candidate-source.port.ts';
import type { ConsumptionStore } from '#assessment/application/ports/consumption-store.port.ts';
import type { TreeObjectReader } from '#assessment/application/ports/tree-object-reader.port.ts';
import type { Assessment } from '#assessment/domain/assessment/assessment.model.ts';
import type { AssessmentWire } from '#assessment/domain/assessment-wire/assessment-wire.model.ts';
import type { EscalationFault } from '#assessment/domain/escalation/escalation.model.ts';
import type { UntrackedDeclaration } from '#shared/domain/untracked-declaration/untracked-declaration.model.ts';

export interface AssessPorts {
  readonly candidates: CandidateSource;
  readonly consumption: ConsumptionStore;
  readonly history: BoundaryHistory;
  readonly objects: TreeObjectReader;
}

export interface AssessRequest {
  readonly baseRef?: string;
  readonly committedOnly?: boolean;
  readonly projection?: 'workspace' | 'staged';
  readonly untracked?: UntrackedDeclaration;
  readonly escalateItem?: number | string;
  readonly escalateReason?: string;
  readonly agent?: string;
}

export type AssessRefusal = EscalationFault | CandidateRefusal | 'no_pending_changes';

export type AssessOutcome =
  | {
      readonly outcome: 'assessed';
      readonly assessment: Assessment;
      readonly wire: AssessmentWire;
      readonly suppression?: BoundarySuppression;
    }
  | { readonly outcome: 'refused'; readonly reason: AssessRefusal };
