import type { Clock } from '#shared/application/ports/clock.port.ts';

export const createSystemClock = (): Clock => ({ now: () => new Date() });
