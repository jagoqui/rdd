import type { StalenessClock } from '#review-state/infrastructure/file-store-lock/file-store-lock.model.ts';

export interface BreakRequest {
  readonly lockPath: string;
  readonly claimText: string;
  readonly clock: StalenessClock;
}

export interface BreakClaim {
  readonly marker: string;
  readonly abandoned: ReadonlyArray<string>;
}
