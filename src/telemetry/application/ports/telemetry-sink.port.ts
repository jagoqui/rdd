import type { RoleTelemetryEvent, TelemetryEvent } from '#telemetry/domain/telemetry-event/telemetry-event.model.ts';

// Fire and forget: `emit` and `emitRole` never throw and never make the caller wait for the collector.
export interface TelemetrySink {
  readonly emit: (event: TelemetryEvent) => void;
  readonly emitRole: (event: RoleTelemetryEvent) => void;
}
