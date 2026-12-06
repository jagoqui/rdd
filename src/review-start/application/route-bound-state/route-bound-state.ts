import { acknowledgementTransition } from '#review-start/domain/start-result/execute-transition/build-execute-transitions.ts';
import type { StartRecord } from '#review-start/domain/start-result/start-record.model.ts';
import type { StatusWire, StopReasonCode } from '#review-start/domain/start-result/start-result.model.ts';
import {
  toStatusExecuteWire,
  toStatusStopWire,
} from '#review-start/domain/start-result/to-status-wire/to-status-wire.ts';

const REVIEWER_CAPTURE_PLACEHOLDER: StopReasonCode = 'reviewer_capture_unavailable_until_t6';
const UNSUPPORTED_STATE_PLACEHOLDER: StopReasonCode = 'unsupported_state_until_t7';

export const routeBoundState = ({ revision, state }: StartRecord): StatusWire => {
  const context = { target: state.target, lineage: state.lineage, revision };
  if (state.status === 'approved' && state.acknowledgementToken !== undefined) {
    return toStatusExecuteWire(
      state.target,
      acknowledgementTransition({
        lineage: state.lineage,
        targetIdentity: state.target.identity,
        revision,
        token: state.acknowledgementToken,
      }),
      { lineage: state.lineage, revision },
    );
  }
  return toStatusStopWire(
    state.status === 'reviewing' ? REVIEWER_CAPTURE_PLACEHOLDER : UNSUPPORTED_STATE_PLACEHOLDER,
    context,
  );
};
