import { serializeOverrideRecord } from '#mode/domain/clone-override/serialize-override-record/serialize-override-record.ts';
import { createOverrideRecordFixture, REVISION_A, REVISION_B } from '#testing/mocks/override-record.mock.ts';

describe('serializeOverrideRecord', () => {
  it('writes the schema and the fields in canonical order', () => {
    const record = createOverrideRecordFixture({ generation: 2, previousRevision: REVISION_B, mode: 'inherit' });

    expect(serializeOverrideRecord(record)).toBe(
      `{"schema":"rdd.rdd-mode-override/v1","generation":2,"previous_revision":"${REVISION_B}","mode":"inherit",` +
        `"recorded_at":"2026-12-06T10:20:30.456Z","revision":"${REVISION_A}"}`,
    );
  });

  it('omits the previous revision of the first generation', () => {
    expect(serializeOverrideRecord(createOverrideRecordFixture())).not.toContain('previous_revision');
  });
});
