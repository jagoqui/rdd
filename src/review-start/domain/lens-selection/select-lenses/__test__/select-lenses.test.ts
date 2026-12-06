import { parseLensNames } from '#review-start/domain/lens-selection/parse-lens-names/parse-lens-names.ts';
import { resolveLens } from '#review-start/domain/lens-selection/resolve-lens/resolve-lens.ts';
import { selectLenses } from '#review-start/domain/lens-selection/select-lenses/select-lenses.ts';
import { validateLensReason } from '#review-start/domain/lens-selection/validate-lens-reason/validate-lens-reason.ts';

vi.mock('#review-start/domain/lens-selection/parse-lens-names/parse-lens-names.ts');
vi.mock('#review-start/domain/lens-selection/resolve-lens/resolve-lens.ts');
vi.mock('#review-start/domain/lens-selection/validate-lens-reason/validate-lens-reason.ts');

beforeEach(() => {
  vi.mocked(resolveLens).mockImplementation((name) => (name === 'risk' || name === 'reliability' ? name : undefined));
  vi.mocked(parseLensNames).mockReturnValue({ kind: 'parsed', lenses: ['risk', 'readability'] });
  vi.mocked(validateLensReason).mockReturnValue(true);
});

describe('selectLenses tier defaults', () => {
  it('selects no lens on a passive tier', () => {
    expect(selectLenses({ risk: 'passive' })).toEqual({ kind: 'selected', lenses: [] });
  });

  it('ignores the focus on a passive tier', () => {
    expect(selectLenses({ risk: 'passive', focus: 'whatever' })).toEqual({ kind: 'selected', lenses: [] });
    expect(resolveLens).not.toHaveBeenCalled();
  });

  it('selects reliability on a medium tier without a focus', () => {
    expect(selectLenses({ risk: 'medium' })).toEqual({ kind: 'selected', lenses: ['reliability'] });
    expect(resolveLens).toHaveBeenCalledWith('reliability');
  });

  it('selects the focus lens on a medium tier', () => {
    expect(selectLenses({ risk: 'medium', focus: 'risk' })).toEqual({ kind: 'selected', lenses: ['risk'] });
    expect(resolveLens).toHaveBeenCalledWith('risk');
  });

  it('refuses an unknown focus on a medium tier', () => {
    expect(selectLenses({ risk: 'medium', focus: 'speed' })).toEqual({ kind: 'invalid', fault: 'focus_unknown' });
  });

  it('selects the four lenses in canonical order on a high tier', () => {
    expect(selectLenses({ risk: 'high' })).toEqual({
      kind: 'selected',
      lenses: ['risk', 'resilience', 'readability', 'reliability'],
    });
  });

  it('ignores the focus on a high tier', () => {
    expect(selectLenses({ risk: 'high', focus: 'speed' })).toMatchObject({ kind: 'selected' });
  });

  it('treats an empty lens list without a reason as no selection', () => {
    expect(selectLenses({ risk: 'medium', lenses: [] })).toEqual({ kind: 'selected', lenses: ['reliability'] });
  });

  it('treats an empty reason without lenses as no selection', () => {
    expect(selectLenses({ risk: 'medium', lensesReason: '' })).toEqual({ kind: 'selected', lenses: ['reliability'] });
  });
});

describe('selectLenses agent selection', () => {
  it.each(['medium', 'high'] as const)(
    'replaces the %s default with the parsed lenses and keeps the reason',
    (risk) => {
      expect(selectLenses({ risk, lenses: ['readability', 'risk'], lensesReason: 'docs and auth' })).toEqual({
        kind: 'selected',
        lenses: ['risk', 'readability'],
        lensesReason: 'docs and auth',
      });
      expect(parseLensNames).toHaveBeenCalledWith(['readability', 'risk']);
      expect(validateLensReason).toHaveBeenCalledWith('docs and auth');
    },
  );

  it('requires the reason with the lenses', () => {
    expect(selectLenses({ risk: 'high', lenses: ['risk'] })).toEqual({
      kind: 'invalid',
      fault: 'lens_selection_unpaired',
    });
  });

  it('requires the lenses with the reason', () => {
    expect(selectLenses({ risk: 'high', lensesReason: 'why' })).toEqual({
      kind: 'invalid',
      fault: 'lens_selection_unpaired',
    });
  });

  it('treats an empty lens list with a reason as unpaired', () => {
    expect(selectLenses({ risk: 'high', lenses: [], lensesReason: 'why' })).toEqual({
      kind: 'invalid',
      fault: 'lens_selection_unpaired',
    });
  });

  it('refuses the lenses together with a focus', () => {
    expect(selectLenses({ risk: 'medium', focus: 'risk', lenses: ['risk'], lensesReason: 'why' })).toEqual({
      kind: 'invalid',
      fault: 'lens_focus_conflict',
    });
    expect(parseLensNames).not.toHaveBeenCalled();
  });

  it.each(['lens_unknown', 'lens_repeated'] as const)('passes the %s fault through', (fault) => {
    vi.mocked(parseLensNames).mockReturnValue({ kind: 'invalid', fault });

    expect(selectLenses({ risk: 'high', lenses: ['x'], lensesReason: 'why' })).toEqual({ kind: 'invalid', fault });
  });

  it('refuses an invalid reason', () => {
    vi.mocked(validateLensReason).mockReturnValue(false);

    expect(selectLenses({ risk: 'high', lenses: ['risk'], lensesReason: ' ' })).toEqual({
      kind: 'invalid',
      fault: 'lens_reason_invalid',
    });
  });

  it('refuses a complete selection on a passive tier', () => {
    expect(selectLenses({ risk: 'passive', lenses: ['risk'], lensesReason: 'why' })).toEqual({
      kind: 'invalid',
      fault: 'lenses_on_passive',
    });
  });

  it('checks the pairing before the passive tier', () => {
    expect(selectLenses({ risk: 'passive', lenses: ['risk'] })).toEqual({
      kind: 'invalid',
      fault: 'lens_selection_unpaired',
    });
  });
});
