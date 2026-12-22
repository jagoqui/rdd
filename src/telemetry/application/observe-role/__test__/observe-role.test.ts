import { observeRole } from '#telemetry/application/observe-role/observe-role.ts';
import type { RoleTelemetryEvent } from '#telemetry/domain/telemetry-event/telemetry-event.model.ts';

const run = { role: 'lens', backend: 'llm_api', model: 'gpt-5.1', contextBytes: 2048 };

const setup = () => {
  const events: Array<RoleTelemetryEvent> = [];
  let tick = 0;
  const nextTick = (): number => {
    tick += 1;
    return tick - 1;
  };
  const clock = { now: () => new Date(1000 + nextTick() * 40) };
  return {
    events,
    ports: { sink: { emit: () => undefined, emitRole: (event: RoleTelemetryEvent) => events.push(event) }, clock },
  };
};

describe('observeRole', () => {
  it('returns the outcome untouched and reports names, size, tokens and duration', async () => {
    const { events, ports } = setup();
    const outcome = { kind: 'completed' as const, content: 'ANSWER', usage: { inputTokens: 10, outputTokens: 4 } };

    await expect(observeRole(ports, run, async () => outcome)).resolves.toBe(outcome);
    expect(events).toEqual([
      {
        ...run,
        outcome: 'ok',
        inputTokens: 10,
        outputTokens: 4,
        durationMs: 40,
        startedAt: new Date(1000),
      },
    ]);
    expect(JSON.stringify(events)).not.toContain('ANSWER');
  });

  it('reports a completed run without usage and omits the token fields', async () => {
    const { events, ports } = setup();

    await observeRole(ports, run, async () => ({ kind: 'completed' as const, content: 'x' }));

    expect(events[0]).not.toHaveProperty('inputTokens');
    expect(events[0]).not.toHaveProperty('outputTokens');
  });

  it('reports a failed run with its reason code', async () => {
    const { events, ports } = setup();

    await observeRole(ports, run, async () => ({ kind: 'failed' as const, reason: 'rate_limited' }));

    expect(events[0]).toMatchObject({ outcome: 'error', reason: 'rate_limited' });
  });

  it('drops a failure reason that is not shaped like a code', async () => {
    const { events, ports } = setup();

    await observeRole(ports, run, async () => ({ kind: 'failed' as const, reason: 'Bad key sk-123 at /home/x' }));

    expect(events[0]).toMatchObject({ outcome: 'error' });
    expect(events[0]).not.toHaveProperty('reason');
  });

  it('reports a thrown error as a threw reason without its message and rethrows it', async () => {
    const { events, ports } = setup();
    const boom = new Error('secret key');

    await expect(
      observeRole(ports, run, async () => {
        throw boom;
      }),
    ).rejects.toBe(boom);
    expect(events[0]).toMatchObject({ outcome: 'error', reason: 'threw' });
    expect(JSON.stringify(events)).not.toContain('secret');
  });

  it('reports a model name that is not shaped like one as unknown', async () => {
    const { events, ports } = setup();

    await observeRole(ports, { ...run, model: 'my model; drop table' }, async () => ({
      kind: 'completed' as const,
    }));

    expect(events[0]?.model).toBe('unknown');
  });

  it('reports a backend name that is not shaped like a code as unknown', async () => {
    const { events, ports } = setup();

    await observeRole(ports, { ...run, backend: 'https://llm.example/v1' }, async () => ({
      kind: 'completed' as const,
    }));

    expect(events[0]?.backend).toBe('unknown');
  });
});
