import { CANONICAL_LENSES, DEFAULT_MEDIUM_LENS } from '#review-start/domain/lens-selection/lens-selection.constants.ts';
import type {
  LensFault,
  LensSelection,
  SelectLensesInput,
} from '#review-start/domain/lens-selection/lens-selection.model.ts';
import { parseLensNames } from '#review-start/domain/lens-selection/parse-lens-names/parse-lens-names.ts';
import { resolveLens } from '#review-start/domain/lens-selection/resolve-lens/resolve-lens.ts';
import { validateLensReason } from '#review-start/domain/lens-selection/validate-lens-reason/validate-lens-reason.ts';

const invalid = (fault: LensFault): LensSelection => ({ kind: 'invalid', fault });

const tierDefault = ({ risk, focus }: SelectLensesInput): LensSelection => {
  if (risk === 'passive') {
    return { kind: 'selected', lenses: [] };
  }
  if (risk === 'high') {
    return { kind: 'selected', lenses: CANONICAL_LENSES };
  }
  const lens = resolveLens(focus ?? DEFAULT_MEDIUM_LENS);
  return lens === undefined ? invalid('focus_unknown') : { kind: 'selected', lenses: [lens] };
};

const agentSelection = (input: SelectLensesInput, names: ReadonlyArray<string>, reason: string): LensSelection => {
  if (input.focus !== undefined) {
    return invalid('lens_focus_conflict');
  }
  const parsed = parseLensNames(names);
  if (parsed.kind === 'invalid') {
    return invalid(parsed.fault);
  }
  if (!validateLensReason(reason)) {
    return invalid('lens_reason_invalid');
  }
  return input.risk === 'passive'
    ? invalid('lenses_on_passive')
    : { kind: 'selected', lenses: parsed.lenses, lensesReason: reason };
};

export const selectLenses = (input: SelectLensesInput): LensSelection => {
  const names = input.lenses ?? [];
  const reason = input.lensesReason ?? '';
  if (names.length === 0 && reason === '') {
    return tierDefault(input);
  }
  return names.length === 0 || reason === ''
    ? invalid('lens_selection_unpaired')
    : agentSelection(input, names, reason);
};
