import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import { parseCorrection } from '#review-state/domain/review-state/parse-correction/parse-correction.ts';

vi.mock('#review-state/domain/review-state/is-record/is-record.ts');

const full = { proposedLines: 12, snapshot: 'sha256:snap', actualLines: 10, fixDeltaHash: 'sha256:delta' };

describe('parseCorrection', () => {
  beforeEach(() => {
    vi.mocked(isRecord).mockImplementation(
      (value) => typeof value === 'object' && value !== null && !Array.isArray(value),
    );
  });

  it('parses every field and drops unknown ones', () => {
    expect(parseCorrection({ ...full, extra: 1 })).toEqual(full);
  });

  it('parses a plan that only carries the proposed lines', () => {
    expect(parseCorrection({ proposedLines: 0 })).toEqual({ proposedLines: 0 });
  });

  it.each([
    ['not an object', 'text'],
    ['a missing proposal', {}],
    ['a fractional proposal', { proposedLines: 1.5 }],
    ['a negative proposal', { proposedLines: -1 }],
    ['a non-text snapshot', { ...full, snapshot: 3 }],
    ['a negative actual count', { ...full, actualLines: -2 }],
    ['a non-text fix delta hash', { ...full, fixDeltaHash: 3 }],
  ])('rejects %s', (_label, value) => {
    expect(parseCorrection(value)).toBeUndefined();
  });
});
