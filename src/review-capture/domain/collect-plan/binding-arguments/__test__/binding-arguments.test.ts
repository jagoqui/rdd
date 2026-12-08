import { createCaptureRecord } from '#review-capture/domain/capture-record/capture-record.mock.ts';
import { bindingArguments } from '#review-capture/domain/collect-plan/binding-arguments/binding-arguments.ts';

describe('bindingArguments', () => {
  it('binds the lineage, the target identity and the capture phase revision', () => {
    const record = createCaptureRecord();

    expect(bindingArguments(record)).toEqual([
      { name: 'lineage', value: record.lineage },
      { name: 'target', value: record.target.identity },
      { name: 'expected-revision', value: record.phaseRevision },
    ]);
  });
});
