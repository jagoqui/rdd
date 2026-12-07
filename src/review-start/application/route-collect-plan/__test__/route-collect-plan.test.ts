import { createRecord, LINEAGE } from '#review-start/application/__test__/review-start-ports.harness.ts';
import { routeCollectPlan } from '#review-start/application/route-collect-plan/route-collect-plan.ts';

const record = createRecord();

describe('routeCollectPlan', () => {
  it('turns a collect plan into the collect answer bound to the phase revision', () => {
    const wire = routeCollectPlan(record, {
      kind: 'collect',
      reason: 'provider_refuter_required',
      revision: 'sha256:phase',
      inputs: [
        {
          role: 'refuter',
          operation: 'review.capture-refuter',
          arguments: [{ name: 'lineage', value: LINEAGE }],
        },
      ],
    });

    expect(wire).toMatchObject({
      action: 'collect',
      reason_code: 'provider_refuter_required',
      lineage_id: LINEAGE,
      revision: 'sha256:phase',
      inputs: [{ role: 'refuter', operation: 'review.capture-refuter' }],
    });
  });

  it('turns a stop plan into the typed stop bound to the phase revision', () => {
    expect(
      routeCollectPlan(record, { kind: 'stop', reason: 'unachievable_lens_slot', revision: 'sha256:phase' }),
    ).toMatchObject({
      action: 'stop',
      reason_code: 'unachievable_lens_slot',
      lineage_id: LINEAGE,
      revision: 'sha256:phase',
    });
  });
});
