import type {
  COLLECT_REASON_CODES,
  COLLECT_ROLES,
} from '#review-start/domain/start-result/collect-transition/collect-transition.constants.ts';
import type {
  ReviewedTarget,
  ReviewLens,
  RiskReasonView,
  TargetKind,
} from '#review-start/domain/start-result/start-record.model.ts';
import type {
  EXECUTE_REASON_CODES,
  REFUSAL_REASON_CODES,
  START_OPERATION,
  START_SCHEMA_ID,
  STATUS_SCHEMA_ID,
  STOP_REASON_CODES,
} from '#review-start/domain/start-result/start-result.constants.ts';
import type { TransitionArgument } from '#shared/domain/transition/transition.model.ts';

export type CollectReasonCode = (typeof COLLECT_REASON_CODES)[number];
export type CollectRole = (typeof COLLECT_ROLES)[number];
export type ExecuteReasonCode = (typeof EXECUTE_REASON_CODES)[number];
export type StopReasonCode = (typeof STOP_REASON_CODES)[number];
export type RefusalReasonCode = (typeof REFUSAL_REASON_CODES)[number];

export type ModeSource = 'global' | 'workspace' | 'clone';

export type ContinuationView =
  | { readonly kind: 'command'; readonly command: ReadonlyArray<string> }
  | { readonly kind: 'setting'; readonly key: string; readonly value: true };

export interface StopContext {
  readonly target?: ReviewedTarget;
  readonly lineage?: string;
  readonly revision?: string;
  readonly source?: ModeSource;
  readonly continuation?: ContinuationView;
  readonly reason?: string;
}

export interface ExecuteTransitionWire {
  readonly kind: 'execute';
  readonly reason_code: ExecuteReasonCode;
  readonly operation: string;
  readonly command: string;
  readonly arguments: ReadonlyArray<TransitionArgument>;
}

export interface CollectInputWire {
  readonly role: CollectRole;
  readonly lens?: ReviewLens;
  readonly order?: number;
  readonly operation: string;
  readonly command: string;
  readonly arguments: ReadonlyArray<TransitionArgument>;
}

export interface UntrackedSelectionInputWire extends CollectInputWire {
  readonly role: 'untracked_selection';
  readonly expected_untracked_inventory: string;
  readonly eligible_paths: ReadonlyArray<string>;
}

export interface AcknowledgementWire {
  readonly operation: string;
  readonly command: string;
  readonly arguments: ReadonlyArray<TransitionArgument>;
}

export interface TargetWire {
  readonly kind: TargetKind;
  readonly identity: string;
  readonly base_ref?: string;
  readonly projection?: 'staged';
}

export interface StartTargetWire extends TargetWire {
  readonly base_tree: string;
  readonly candidate_tree: string;
}

export interface StopDetailWire {
  readonly description: string;
  readonly source?: ModeSource;
  readonly continuation?: ContinuationView;
  readonly reason?: string;
  // Added by the server layer when it can offer the provider connection page; the use case never sets it.
  readonly connect_url?: string;
}

export interface ReasonWire {
  readonly code: string;
  readonly path?: string;
  readonly detail?: string;
}

export type ForecastKind = 'execute' | 'collect' | 'stop';

export interface ForecastStepWire {
  readonly step: 1;
  readonly kind: ForecastKind;
  readonly reason_code: string;
  readonly description: string;
}

// Descriptive only: a client routes from the transition, never from the forecast.
export interface ForecastWire {
  readonly horizon: 'partial' | 'terminal';
  readonly steps: readonly [ForecastStepWire];
}

export interface StatusExecuteWire {
  readonly schema: typeof STATUS_SCHEMA_ID;
  readonly action: 'execute';
  readonly reason_code: ExecuteReasonCode;
  readonly target: TargetWire;
  readonly lineage_id?: string;
  readonly revision?: string;
  readonly forecast: ForecastWire;
  readonly next_transition: ExecuteTransitionWire;
}

export interface StatusStopWire {
  readonly schema: typeof STATUS_SCHEMA_ID;
  readonly action: 'stop';
  readonly reason_code: StopReasonCode;
  readonly target?: TargetWire;
  readonly lineage_id?: string;
  readonly revision?: string;
  readonly forecast: ForecastWire;
  readonly stop: StopDetailWire;
}

export interface StatusRefusedWire {
  readonly schema: typeof STATUS_SCHEMA_ID;
  readonly action: 'refused';
  readonly reason_code: RefusalReasonCode;
  readonly description: string;
}

export interface StatusCollectWire {
  readonly schema: typeof STATUS_SCHEMA_ID;
  readonly action: 'collect';
  readonly reason_code: CollectReasonCode;
  readonly lineage_id: string;
  readonly revision: string;
  readonly target: TargetWire;
  readonly forecast: ForecastWire;
  readonly inputs: ReadonlyArray<CollectInputWire>;
}

// The untracked-selection collect precedes any candidate, so it has no target, lineage or revision: the caller answers
// by running the same STATUS again with the scope and the paths it chose.
export interface StatusUntrackedCollectWire {
  readonly schema: typeof STATUS_SCHEMA_ID;
  readonly action: 'collect';
  readonly reason_code: 'intended_untracked_selection_required';
  readonly forecast: ForecastWire;
  readonly inputs: readonly [UntrackedSelectionInputWire];
}

export type StatusWire =
  StatusExecuteWire | StatusCollectWire | StatusUntrackedCollectWire | StatusStopWire | StatusRefusedWire;

interface StartEnvelopeWire {
  readonly schema: typeof START_SCHEMA_ID;
  readonly contract: string;
  readonly operation: typeof START_OPERATION;
}

export interface StartedWire extends StartEnvelopeWire {
  readonly action: 'created' | 'replayed' | 'closed';
  readonly lenses_required: boolean;
  readonly lineage_id: string;
  readonly revision: string;
  readonly state: 'reviewing' | 'approved';
  readonly risk_level: 'passive' | 'medium' | 'high';
  readonly selected_lenses: ReadonlyArray<string>;
  readonly lenses_reason?: string;
  readonly target: StartTargetWire;
  readonly changed_files: number;
  readonly changed_lines: number;
  readonly correction_budget: number;
  readonly risk_reasons: ReadonlyArray<ReasonWire>;
  readonly escalation?: { readonly item: number; readonly id: string };
  readonly consent_channel: 'relay' | 'elicitation' | 'none';
  readonly next_transition?: ExecuteTransitionWire;
  readonly acknowledgement?: AcknowledgementWire;
}

export interface DeclinedWire extends StartEnvelopeWire {
  readonly action: 'declined';
  readonly risk_level: 'medium' | 'high';
  readonly changed_files: number;
  readonly changed_lines: number;
}

export interface StartStopWire extends StartEnvelopeWire {
  readonly action: 'stop';
  readonly reason_code: StopReasonCode;
  readonly target?: TargetWire;
  readonly lineage_id?: string;
  readonly revision?: string;
  readonly stop: StopDetailWire;
}

export interface StartRefusedWire extends StartEnvelopeWire {
  readonly action: 'refused';
  readonly reason_code: RefusalReasonCode;
  readonly description: string;
}

export type StartResultWire = StartedWire | DeclinedWire | StartStopWire | StartRefusedWire;

export interface AssessedCounts {
  readonly changedPaths: number;
  readonly changedLines: number;
  readonly reasons: ReadonlyArray<RiskReasonView>;
}
