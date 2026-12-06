import { encodeRecord } from '#review-state/domain/review-state/encode-record/encode-record.ts';
import { createReviewState } from '#review-state/domain/review-state/review-state.mock.ts';
import type { ReviewRecord } from '#review-state/domain/review-state/review-state.model.ts';

describe('encodeRecord', () => {
  it('writes the record as indented JSON with a final newline', () => {
    const record: ReviewRecord = {
      schema: 'rdd.review-state-record/v2',
      revision: 'sha256:rev',
      state: createReviewState(),
    };

    const text = new TextDecoder().decode(encodeRecord(record));

    expect(text.endsWith('}\n')).toBe(true);
    expect(JSON.parse(text)).toEqual(record);
    expect(text).toContain('\n  "revision": "sha256:rev"');
  });
});
