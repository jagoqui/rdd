import type { Clock } from '#shared/application/ports/clock.port.ts';
import type { TelemetrySink } from '#telemetry/application/ports/telemetry-sink.port.ts';

export interface ObserveRolePorts {
  readonly sink: TelemetrySink;
  readonly clock: Clock;
}

// What is known about the run before it starts: names and a size, never the prompt itself.
export interface ObservedRole {
  readonly role: string;
  readonly backend: string;
  readonly model: string;
  readonly contextBytes: number;
}

export type ObservedRoleOutcome =
  | {
      readonly kind: 'completed';
      readonly usage?: { readonly inputTokens: number; readonly outputTokens: number };
    }
  | { readonly kind: 'failed'; readonly reason: string };
