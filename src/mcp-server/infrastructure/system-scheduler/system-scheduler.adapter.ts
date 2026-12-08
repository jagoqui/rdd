import type { Scheduler } from '#mcp-server/application/ports/scheduler.port.ts';

// The timer never keeps the process alive.
export const createSystemScheduler = (): Scheduler => (task, delayMs) => {
  const timer = setTimeout(task, delayMs);
  timer.unref();
  return () => clearTimeout(timer);
};
