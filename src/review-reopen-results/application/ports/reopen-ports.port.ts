import type {
  ReopenableRecord,
  ReopenableState,
} from '#review-reopen-results/domain/reopenable-state/reopenable-state.model.ts';

export type ReopenReplaceOutcome<S extends ReopenableState> =
  | { readonly kind: 'replaced'; readonly record: ReopenableRecord<S> }
  | { readonly kind: 'stale'; readonly revision: string }
  | { readonly kind: 'missing' };

export interface ReopenStore<S extends ReopenableState> {
  readonly read: (lineage: string) => Promise<ReopenableRecord<S> | undefined>;
  readonly replace: (lineage: string, expectedRevision: string, next: S) => Promise<ReopenReplaceOutcome<S>>;
}

export interface ReopenClock {
  readonly now: () => Date;
}

export interface ReopenPorts<S extends ReopenableState> {
  readonly store: ReopenStore<S>;
  readonly clock: ReopenClock;
}
