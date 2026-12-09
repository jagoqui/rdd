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

// One reviewer role run (lens, refuter or validator). The model is a name, the sizes are numbers; the prompt and the
// answer never reach this shape. Tokens are only present when the backend reported them.
export interface RoleTelemetryEvent {
  readonly role: string;
  readonly backend: string;
  readonly model: string;
  readonly outcome: 'ok' | 'error';
  readonly reason?: string;
  readonly contextBytes: number;
  readonly inputTokens?: number;
  readonly outputTokens?: number;
  readonly durationMs: number;
  readonly startedAt: Date;
}
