import { createWireRecord, LINEAGE } from '#review-capture/domain/capture-wire/__test__/capture-wire.fixture.ts';
import { toCaptureRefuterWire } from '#review-capture/domain/capture-wire/to-capture-refuter-wire/to-capture-refuter-wire.ts';

describe('toCaptureRefuterWire', () => {
  it('renders the refuter outcome under the capture-refuter operation', () => {
    expect(toCaptureRefuterWire(LINEAGE, { kind: 'captured', record: createWireRecord() })).toMatchObject({
      operation: 'review/capture-refuter',
      outcome: 'captured',
    });
    expect(toCaptureRefuterWire(LINEAGE, { kind: 'unavailable', reason: 'network' })).toMatchObject({
      operation: 'review/capture-refuter',
      outcome: 'unavailable',
    });
  });
});
