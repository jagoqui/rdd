import type { CloneSetting } from '#mode/domain/mode-setting/mode-setting.model.ts';

export type OverrideMode = 'off' | 'inherit';

export interface UnsignedOverrideRecord {
  readonly generation: number;
  readonly previousRevision?: string;
  readonly mode: OverrideMode;
  readonly recordedAt: string;
}

export interface OverrideRecord extends UnsignedOverrideRecord {
  readonly revision: string;
}

export type CloneHead =
  | { readonly kind: 'no-repository' }
  | { readonly kind: 'empty' }
  | { readonly kind: 'record'; readonly record: OverrideRecord }
  | { readonly kind: 'corrupt'; readonly generation: number };

export interface CloneReading {
  readonly clone: CloneSetting;
  readonly revision?: string;
}

export interface CloneChangeRequest {
  readonly head: CloneHead;
  readonly mode: OverrideMode;
  readonly expectedRevision?: string;
  readonly globalIsOff: boolean;
  readonly recordedAt: Date;
}

export type CloneChangeRefusal =
  | 'clone_mode_unavailable'
  | 'clone_mode_revision_mismatch'
  | 'clone_mode_generation_exhausted'
  | 'rdd_disabled';

export type CloneChangePlan =
  | { readonly kind: 'refuse'; readonly reason: CloneChangeRefusal }
  | { readonly kind: 'keep' }
  | { readonly kind: 'publish'; readonly record: OverrideRecord };
