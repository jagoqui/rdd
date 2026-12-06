export type Lens = 'risk' | 'resilience' | 'readability' | 'reliability';

export type LensFault =
  | 'lens_selection_unpaired'
  | 'lens_focus_conflict'
  | 'lens_unknown'
  | 'lens_repeated'
  | 'lens_reason_invalid'
  | 'lenses_on_passive'
  | 'focus_unknown';

export type LensSelection =
  | { readonly kind: 'selected'; readonly lenses: ReadonlyArray<Lens>; readonly lensesReason?: string }
  | { readonly kind: 'invalid'; readonly fault: LensFault };

export interface SelectLensesInput {
  readonly risk: 'passive' | 'medium' | 'high';
  readonly focus?: string;
  readonly lenses?: ReadonlyArray<string>;
  readonly lensesReason?: string;
}

export type ParsedLensNames =
  | { readonly kind: 'parsed'; readonly lenses: ReadonlyArray<Lens> }
  | { readonly kind: 'invalid'; readonly fault: 'lens_unknown' | 'lens_repeated' };
