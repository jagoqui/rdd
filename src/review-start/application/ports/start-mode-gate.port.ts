import type { ContinuationView, ModeSource } from '#review-start/domain/start-result/start-result.model.ts';

export type StartModeOperation = 'read' | 'mutate';

export type StartModeDecision =
  | { readonly allowed: true }
  | { readonly allowed: false; readonly source: ModeSource; readonly continuation: ContinuationView };

export interface StartModeGate {
  readonly authorize: (operation: StartModeOperation) => Promise<StartModeDecision>;
}
