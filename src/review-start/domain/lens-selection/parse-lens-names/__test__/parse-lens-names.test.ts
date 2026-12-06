import { parseLensNames } from '#review-start/domain/lens-selection/parse-lens-names/parse-lens-names.ts';
import { resolveLens } from '#review-start/domain/lens-selection/resolve-lens/resolve-lens.ts';

vi.mock('#review-start/domain/lens-selection/resolve-lens/resolve-lens.ts');

describe('parseLensNames', () => {
  beforeEach(() => {
    vi.mocked(resolveLens).mockImplementation((name) => {
      const trimmed = name.trim();
      return trimmed === 'risk' || trimmed === 'resilience' || trimmed === 'readability' || trimmed === 'reliability'
        ? trimmed
        : undefined;
    });
  });

  it('resolves each name and returns them in canonical order', () => {
    expect(parseLensNames(['reliability', 'risk'])).toEqual({ kind: 'parsed', lenses: ['risk', 'reliability'] });
    expect(parseLensNames(['reliability', 'readability', 'resilience', 'risk'])).toEqual({
      kind: 'parsed',
      lenses: ['risk', 'resilience', 'readability', 'reliability'],
    });
  });

  it('keeps a single lens', () => {
    expect(parseLensNames(['readability'])).toEqual({ kind: 'parsed', lenses: ['readability'] });
  });

  it('reports the first unknown name', () => {
    expect(parseLensNames(['risk', 'speed'])).toEqual({ kind: 'invalid', fault: 'lens_unknown' });
  });

  it('reports a repeated lens, including a repeat spelled with whitespace', () => {
    expect(parseLensNames(['risk', ' risk'])).toEqual({ kind: 'invalid', fault: 'lens_repeated' });
  });

  it('reports an unknown name before a later repeat', () => {
    expect(parseLensNames(['speed', 'risk', 'risk'])).toEqual({ kind: 'invalid', fault: 'lens_unknown' });
  });
});
