import { acknowledgementTransition } from '#review-start/domain/start-result/execute-transition/build-execute-transitions.ts';
import type { StartRecord } from '#review-start/domain/start-result/start-record.model.ts';
import type { StatusWire, StopReasonCode } from '#review-start/domain/start-result/start-result.model.ts';
import {
  toStatusExecuteWire,
  toStatusStopWire,
} from '#review-start/domain/start-result/to-status-wire/to-status-wire.ts';

const UNPLANNED_CAPTURE_STOP: StopReasonCode = 'native_stop_required';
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
    state.status === 'reviewing' || state.status === 'correction_required'
      ? UNPLANNED_CAPTURE_STOP
      : UNSUPPORTED_STATE_PLACEHOLDER,
    context,
  );
};
