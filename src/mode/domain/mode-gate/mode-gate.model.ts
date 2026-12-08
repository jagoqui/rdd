import type { ModeLevel, RddModeStatus } from '#mode/domain/mode-status/mode-status.model.ts';

export type ModeOperation = 'read' | 'mutate' | 'abandon';

export type ModeContinuation =
  | { readonly kind: 'command'; readonly command: ReadonlyArray<string> }
  | { readonly kind: 'setting'; readonly key: string; readonly value: true };

export type ModeGate =
  | { readonly allowed: true; readonly status: RddModeStatus }
  | {
      readonly allowed: false;
      readonly reason: 'rdd_disabled';
      readonly source: ModeLevel;
      readonly continuation: ModeContinuation;
      readonly status: RddModeStatus;
    };
