import { createWireRecord, LINEAGE } from '#review-capture/domain/capture-wire/__test__/capture-wire.fixture.ts';
import { toCaptureLensWire } from '#review-capture/domain/capture-wire/to-capture-lens-wire/to-capture-lens-wire.ts';

describe('toCaptureLensWire', () => {
  it('renders the lens outcome under the capture-result operation', () => {
    expect(toCaptureLensWire(LINEAGE, { kind: 'captured', record: createWireRecord() })).toMatchObject({
      operation: 'review/capture-result',
      outcome: 'captured',
    });
    expect(toCaptureLensWire(LINEAGE, { kind: 'refused', reason: 'record_missing' })).toMatchObject({
      operation: 'review/capture-result',
      outcome: 'refused',
    });
  });
});
