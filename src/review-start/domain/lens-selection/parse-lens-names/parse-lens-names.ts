import { CANONICAL_LENSES } from '#review-start/domain/lens-selection/lens-selection.constants.ts';
import type { Lens, ParsedLensNames } from '#review-start/domain/lens-selection/lens-selection.model.ts';
import { resolveLens } from '#review-start/domain/lens-selection/resolve-lens/resolve-lens.ts';

export const parseLensNames = (names: ReadonlyArray<string>): ParsedLensNames => {
  const chosen = new Set<Lens>();
  for (const name of names) {
    const lens = resolveLens(name);
    if (lens === undefined) {
      return { kind: 'invalid', fault: 'lens_unknown' };
    }
    if (chosen.has(lens)) {
      return { kind: 'invalid', fault: 'lens_repeated' };
    }
    chosen.add(lens);
  }
  return { kind: 'parsed', lenses: CANONICAL_LENSES.filter((lens) => chosen.has(lens)) };
};
