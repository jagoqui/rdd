import type { Clock } from '#shared/application/ports/clock.port.ts';
import type { TelemetrySink } from '#telemetry/application/ports/telemetry-sink.port.ts';

export interface ObserveVerbPorts {
  readonly sink: TelemetrySink;
  readonly clock: Clock;
}

export interface ObservedResult {
  readonly isError: boolean;
  readonly body: object;
}
