import {
  createRecord,
  IDENTITY,
  LINEAGE,
  REVISION,
  TOKEN,
} from '#review-start/application/__test__/review-start-ports.harness.ts';
import { routeBoundState } from '#review-start/application/route-bound-state/route-bound-state.ts';
import type { RecordStatus } from '#review-start/domain/start-result/start-record.model.ts';

describe('routeBoundState', () => {
  it('reoffers the exact acknowledgement of an approved record', () => {
    const wire = routeBoundState(
      createRecord({ status: 'approved', tier: 'passive', lenses: [], acknowledgementToken: TOKEN }),
    );

    expect(wire).toMatchObject({
      action: 'execute',
      reason_code: 'approved_acknowledgement_required',
      lineage_id: LINEAGE,
      revision: REVISION,
      target: { identity: IDENTITY },
      next_transition: { operation: 'review.acknowledge-approved' },
    });
    expect(wire).toMatchObject({
      next_transition: {
        arguments: [
          { token: `--lineage=${LINEAGE}` },
          { token: `--target=${IDENTITY}` },
          { token: `--expected-revision=${REVISION}` },
          { token: `--token=${TOKEN}` },
        ],
      },
    });
  });

  it.each<RecordStatus>(['reviewing', 'correction_required'])(
    'stops natively on a %s record that the collect planner could not plan',
    (status) => {
      expect(routeBoundState(createRecord({ status }))).toMatchObject({
        action: 'stop',
        reason_code: 'native_stop_required',
        lineage_id: LINEAGE,
        revision: REVISION,
        target: { identity: IDENTITY },
      });
    },
  );

  it.each<RecordStatus>(['validating', 'escalated', 'invalidated'])(
    'stops on the %s record until its steps exist',
    (status) => {
      expect(routeBoundState(createRecord({ status }))).toMatchObject({
        action: 'stop',
        reason_code: 'unsupported_state_until_t7',
        lineage_id: LINEAGE,
      });
    },
  );

  it('stops on an approved record that lost its acknowledgement token', () => {
    expect(routeBoundState(createRecord({ status: 'approved' }))).toMatchObject({
      action: 'stop',
      reason_code: 'unsupported_state_until_t7',
    });
  });
});
