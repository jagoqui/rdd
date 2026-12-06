import type { Lens } from '#review-start/domain/lens-selection/lens-selection.model.ts';

export const CANONICAL_LENSES: ReadonlyArray<Lens> = ['risk', 'resilience', 'readability', 'reliability'];

export const DEFAULT_MEDIUM_LENS: Lens = 'reliability';

export const LENS_REASON_MAX_BYTES = 500;
