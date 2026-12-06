import type { UnsupportedFeature } from '#snapshot/domain/refusal/unsupported-feature.model.ts';

export const INDEX_SIGNATURE = 0x44495243;
export const INDEX_HEADER_BYTES = 12;
export const ENTRY_FIXED_BYTES = 62;
export const ENTRY_OID_OFFSET = 40;
export const ENTRY_FLAGS_OFFSET = 60;
export const FLAG_ASSUME_VALID = 0x8000;
export const FLAG_EXTENDED = 0x4000;
export const FLAG_STAGE_MASK = 0x3000;
export const FLAG_STAGE_SHIFT = 12;
export const EXTENDED_SKIP_WORKTREE = 0x4000;
export const EXTENDED_INTENT_TO_ADD = 0x2000;
export const EXTENSION_HEADER_BYTES = 8;
export const MANDATORY_EXTENSIONS: ReadonlyMap<string, UnsupportedFeature> = new Map([
  ['link', 'split-index'],
  ['sdir', 'sparse-index'],
]);
