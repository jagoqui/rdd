import type { CaptureRecordStore } from '#review-capture/application/ports/capture-record-store.port.ts';
import type { CaptureRecord, CaptureUpdate } from '#review-capture/domain/capture-record/capture-record.model.ts';
import type { ReviewStateStore } from '#review-state/application/ports/review-state-store.port.ts';
import { computeCapturePhaseRevision } from '#review-state/domain/review-state/compute-capture-phase-revision/compute-capture-phase-revision.ts';
import type { ReviewCapture, ReviewRecord, ReviewState } from '#review-state/domain/review-state/review-state.model.ts';

const EMPTY_CAPTURE: ReviewCapture = {
  phaseEpoch: 0,
  admittedRoles: [],
  fixFindingIds: [],
  validatorAttempts: [],
  unachievable: [],
};

const toCaptureRecord = ({ revision, state }: ReviewRecord): CaptureRecord => ({
  revision,
  phaseRevision: computeCapturePhaseRevision(state),
  lineage: state.lineage,
  status: state.status,
  target: state.target,
  lenses: state.lenses,
  ...(state.reviewer === undefined ? {} : { reviewer: state.reviewer }),
  capture: state.capture ?? EMPTY_CAPTURE,
  correctionBudget: state.correctionBudget,
  changedLines: state.changedLines,
  ...(state.agent === undefined ? {} : { agent: state.agent }),
  ...(state.acknowledgementToken === undefined ? {} : { acknowledgementToken: state.acknowledgementToken }),
});

const applyUpdate = (state: ReviewState, { status, capture, acknowledgementToken }: CaptureUpdate): ReviewState => {
  const { acknowledgementToken: _previous, ...rest } = state;
  return {
    ...rest,
    status,
    capture,
    ...(acknowledgementToken === undefined ? {} : { acknowledgementToken }),
  };
};

export const createCaptureRecordStore = (store: ReviewStateStore): CaptureRecordStore => ({
  read: async (lineage) => {
    const record = await store.read(lineage);
    return record === undefined ? undefined : toCaptureRecord(record);
  },
  replace: async (lineage, expectedRevision, update) => {
    const current = await store.read(lineage);
    if (current === undefined) {
      return { kind: 'missing' };
    }
    if (current.revision !== expectedRevision) {
      return { kind: 'stale' };
    }
    const outcome = await store.replace(lineage, expectedRevision, applyUpdate(current.state, update));
    return outcome.kind === 'replaced' ? { kind: 'replaced', record: toCaptureRecord(outcome.record) } : outcome;
  },
});
