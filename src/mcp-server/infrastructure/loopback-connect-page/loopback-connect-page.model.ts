import type { ReviewerKeySaver } from '#mcp-server/application/ports/reviewer-key-saver.port.ts';
import type { Scheduler } from '#mcp-server/application/ports/scheduler.port.ts';

export interface LoopbackConnectPageOptions {
  readonly store: ReviewerKeySaver;
  readonly scheduler: Scheduler;
  readonly newToken: () => string;
  readonly lifetimeMs?: number;
}

export interface ConnectRequestContext {
  readonly store: ReviewerKeySaver;
  readonly tokenPath: string;
  readonly portOf: () => number;
  readonly onSaved: () => void;
}
