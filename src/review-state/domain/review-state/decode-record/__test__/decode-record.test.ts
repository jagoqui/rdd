import { computeRevision } from '#review-state/domain/review-state/compute-revision/compute-revision.ts';
import { decodeRecord } from '#review-state/domain/review-state/decode-record/decode-record.ts';
import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import { parseReviewState } from '#review-state/domain/review-state/parse-review-state/parse-review-state.ts';
import { createReviewState } from '#review-state/domain/review-state/review-state.mock.ts';

vi.mock('#review-state/domain/review-state/compute-revision/compute-revision.ts');
vi.mock('#review-state/domain/review-state/is-record/is-record.ts');
vi.mock('#review-state/domain/review-state/parse-review-state/parse-review-state.ts');

const state = createReviewState();
const bytes = (value: unknown): Uint8Array => new TextEncoder().encode(JSON.stringify(value));
const record = { schema: 'rdd.review-state-record/v2', revision: 'sha256:rev', state: { raw: true } };

describe('decodeRecord', () => {
  beforeEach(() => {
    vi.mocked(isRecord).mockImplementation(
      (value) => typeof value === 'object' && value !== null && !Array.isArray(value),
    );
    vi.mocked(parseReviewState).mockReturnValue(state);
    vi.mocked(computeRevision).mockReturnValue('sha256:rev');
  });

  it('returns the record when the schema and the recomputed revision match', () => {
    expect(decodeRecord(bytes(record))).toEqual({ schema: record.schema, revision: 'sha256:rev', state });
    expect(parseReviewState).toHaveBeenCalledWith({ raw: true });
    expect(computeRevision).toHaveBeenCalledWith(state);
  });

  it('rejects malformed JSON', () => {
    expect(decodeRecord(new TextEncoder().encode('{nope'))).toBeUndefined();
  });

  it.each([
    ['a JSON array', []],
    ['a foreign schema', { ...record, schema: 'other/v1' }],
    ['a missing revision', { ...record, revision: undefined }],
    ['a stale revision', { ...record, revision: 'sha256:old' }],
  ])('rejects %s', (_label, value) => {
    expect(decodeRecord(bytes(value))).toBeUndefined();
  });

  it('rejects a state the parser refuses', () => {
    vi.mocked(parseReviewState).mockReturnValue(undefined);

    expect(decodeRecord(bytes(record))).toBeUndefined();
    expect(computeRevision).not.toHaveBeenCalled();
  });

  it('rejects a payload above 32 MiB without parsing it', () => {
    expect(decodeRecord(new Uint8Array(32 * 1024 * 1024 + 1))).toBeUndefined();
    expect(parseReviewState).not.toHaveBeenCalled();
  });

  it('accepts a payload of exactly 32 MiB when it is valid', () => {
    const padded = new Uint8Array(32 * 1024 * 1024).fill(0x20);
    padded.set(bytes(record));

    expect(decodeRecord(padded)).toEqual({ schema: record.schema, revision: 'sha256:rev', state });
  });
});
