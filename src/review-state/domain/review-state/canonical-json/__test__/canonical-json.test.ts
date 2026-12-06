import { canonicalJson } from '#review-state/domain/review-state/canonical-json/canonical-json.ts';
import { isRecord } from '#review-state/domain/review-state/is-record/is-record.ts';

vi.mock('#review-state/domain/review-state/is-record/is-record.ts');

describe('canonicalJson', () => {
  beforeEach(() => {
    vi.mocked(isRecord).mockImplementation(
      (value) => typeof value === 'object' && value !== null && !Array.isArray(value),
    );
  });

  it('sorts keys at every depth and stays compact', () => {
    expect(canonicalJson({ b: 1, a: { d: [{ z: 1, y: 2 }], c: 'x' } })).toBe(
      '{"a":{"c":"x","d":[{"y":2,"z":1}]},"b":1}',
    );
  });

  it('is independent of the insertion order', () => {
    expect(canonicalJson({ a: 1, b: 2 })).toBe(canonicalJson({ b: 2, a: 1 }));
  });

  it('omits undefined members and keeps array order', () => {
    expect(canonicalJson({ a: undefined, b: [3, 1, 2], c: null })).toBe('{"b":[3,1,2],"c":null}');
  });

  it('serialises scalars as JSON', () => {
    expect(canonicalJson('x')).toBe('"x"');
    expect(canonicalJson(7)).toBe('7');
  });
});
