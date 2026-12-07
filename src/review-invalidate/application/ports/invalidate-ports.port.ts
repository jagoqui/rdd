import type { InvalidatableRecord } from '#review-invalidate/domain/is-pristine/is-pristine.model.ts';

export type InvalidationWrite =
  | { readonly kind: 'invalidated'; readonly revision: string }
  | { readonly kind: 'stale' }
  | { readonly kind: 'missing' };

export interface InvalidationStore {
  readonly read: (lineage: string) => Promise<InvalidatableRecord | undefined>;
  readonly markInvalidated: (lineage: string, expectedRevision: string, reason: string) => Promise<InvalidationWrite>;
}

export interface InvalidateModeProbe {
  readonly isEnabled: () => Promise<boolean>;
}

export interface InvalidatePorts {
  readonly store: InvalidationStore;
  readonly mode: InvalidateModeProbe;
}
