import type { AdmittedRoleValue } from '#review-capture/domain/admission/admission.model.ts';
import type { CandidateTarget } from '#review-capture/domain/candidate-target/candidate-target.model.ts';
import type { RECORD_STATUSES } from '#review-capture/domain/capture-record/capture-record.constants.ts';
import type { ReviewLens } from '#review-capture/domain/review-lens/review-lens.model.ts';

export type RecordStatus = (typeof RECORD_STATUSES)[number];

export interface FrozenRoleModel {
  readonly model: string;
  readonly reasoningEffort?: string;
}

export interface FrozenReviewer {
  readonly baseUrl: string;
  readonly temperature: number;
  readonly roles: {
    readonly lens: FrozenRoleModel;
    readonly refuter: FrozenRoleModel;
    readonly validator: FrozenRoleModel;
  };
}

export interface RecordCorrection {
  readonly proposedLines: number;
  readonly snapshot?: string;
  readonly actualLines?: number;
  readonly fixDeltaHash?: string;
}

export interface UnachievableSlot {
  readonly lens: ReviewLens;
  readonly order: number;
  readonly reason: string;
  readonly detail?: string;
}

export interface RecordCapture {
  readonly phaseEpoch: number;
  readonly admittedRoles: ReadonlyArray<AdmittedRoleValue>;
  readonly fixFindingIds: ReadonlyArray<string>;
  readonly correction?: RecordCorrection;
  readonly validatorAttempts: ReadonlyArray<string>;
  readonly unachievable: ReadonlyArray<UnachievableSlot>;
}

export interface CaptureRecord {
  readonly revision: string;
  readonly phaseRevision: string;
  readonly lineage: string;
  readonly status: RecordStatus;
  readonly target: CandidateTarget;
  readonly lenses: ReadonlyArray<ReviewLens>;
  readonly reviewer?: FrozenReviewer;
  readonly capture: RecordCapture;
  readonly correctionBudget: number;
  readonly changedLines: number;
  readonly agent?: string;
  readonly acknowledgementToken?: string;
}

export interface CaptureUpdate {
  readonly status: RecordStatus;
  readonly capture: RecordCapture;
  readonly acknowledgementToken?: string;
}
