export type TelemetryOutcome = 'ok' | 'error' | 'threw';

// Content-free by construction: every field is a closed name, a code or a number. There is no free-text field, so a
// diff, a prompt or a finding has no place to travel (RF-O1).
export interface TelemetryEvent {
  readonly verb: string;
  readonly outcome: TelemetryOutcome;
  readonly reason?: string;
  readonly durationMs: number;
  readonly startedAt: Date;
}
