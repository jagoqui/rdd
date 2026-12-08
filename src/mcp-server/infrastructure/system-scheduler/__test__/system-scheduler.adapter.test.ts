import { createSystemScheduler } from '#mcp-server/infrastructure/system-scheduler/system-scheduler.adapter.ts';

describe('createSystemScheduler', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('runs the task once after the delay', () => {
    const task = vi.fn();
    createSystemScheduler()(task, 1000);

    vi.advanceTimersByTime(999);
    expect(task).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    vi.advanceTimersByTime(5000);

    expect(task).toHaveBeenCalledOnce();
  });

  it('never runs a cancelled task', () => {
    const task = vi.fn();
    createSystemScheduler()(task, 1000)();

    vi.advanceTimersByTime(5000);

    expect(task).not.toHaveBeenCalled();
  });
});
