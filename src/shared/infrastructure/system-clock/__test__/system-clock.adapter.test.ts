import { createSystemClock } from '#shared/infrastructure/system-clock/system-clock.adapter.ts';

describe('createSystemClock', () => {
  it('reads the current wall-clock time', () => {
    vi.useFakeTimers({ now: new Date('2026-12-06T00:00:00.000Z') });

    expect(createSystemClock().now()).toEqual(new Date('2026-12-06T00:00:00.000Z'));

    vi.useRealTimers();
  });
});
