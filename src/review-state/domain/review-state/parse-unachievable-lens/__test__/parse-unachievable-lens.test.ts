import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';
import { parseUnachievableLens } from '#review-state/domain/review-state/parse-unachievable-lens/parse-unachievable-lens.ts';

vi.mock('#review-state/domain/review-state/is-record/is-record.ts');

const valid = { lens: 'risk', order: 1, reason: 'binding_mismatch', detail: 'two slots' };

describe('parseUnachievableLens', () => {
  beforeEach(() => {
    vi.mocked(isRecord).mockImplementation(
      (value) => typeof value === 'object' && value !== null && !Array.isArray(value),
    );
  });

  it('parses the lens, the order, the reason and the detail', () => {
    expect(parseUnachievableLens({ ...valid, extra: 1 })).toEqual(valid);
  });

  it('parses an entry without a detail', () => {
    const { detail: _detail, ...withoutDetail } = valid;

    expect(parseUnachievableLens(withoutDetail)).toEqual(withoutDetail);
  });

  it.each([
    ['not an object', 'text'],
    ['an unknown lens', { ...valid, lens: 'speed' }],
    ['a negative order', { ...valid, order: -1 }],
    ['an empty reason', { ...valid, reason: '' }],
    ['a non-text detail', { ...valid, detail: 4 }],
  ])('rejects %s', (_label, value) => {
    expect(parseUnachievableLens(value)).toBeUndefined();
  });
});
