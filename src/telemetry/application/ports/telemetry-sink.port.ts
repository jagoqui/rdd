import type { TelemetryEvent } from '#telemetry/domain/telemetry-event/telemetry-event.model.ts';

// Fire and forget: `emit` never throws and never makes the caller wait for the collector.
export interface TelemetrySink {
  readonly emit: (event: TelemetryEvent) => void;
}
