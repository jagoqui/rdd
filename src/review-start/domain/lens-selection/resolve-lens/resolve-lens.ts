import { CANONICAL_LENSES } from '#review-start/domain/lens-selection/lens-selection.constants.ts';
import type { Lens } from '#review-start/domain/lens-selection/lens-selection.model.ts';

export const resolveLens = (name: string): Lens | undefined => {
  const trimmed = name.trim();
  return CANONICAL_LENSES.find((lens) => lens === trimmed);
};
