import { observeVerb } from '#telemetry/application/observe-verb/observe-verb.ts';
import type { TelemetryEvent } from '#telemetry/domain/telemetry-event/telemetry-event.model.ts';

const setup = () => {
  const events: Array<TelemetryEvent> = [];
  let tick = 0;
  const nextTick = (): number => {
    tick += 1;
    return tick - 1;
  };
  const clock = { now: () => new Date(1000 + nextTick() * 25) };
  return {
    events,
    ports: { sink: { emit: (event: TelemetryEvent) => events.push(event), emitRole: () => undefined }, clock },
  };
};

describe('observeVerb', () => {
  it('returns the result untouched and emits one ok event with its duration', async () => {
    const { events, ports } = setup();
    const result = { isError: false, body: { ok: true } };

    await expect(observeVerb(ports, 'status', async () => result)).resolves.toBe(result);
    expect(events).toEqual([{ verb: 'status', outcome: 'ok', durationMs: 25, startedAt: new Date(1000) }]);
  });

  it('reports a typed refusal as an error event with its reason code', async () => {
    const { events, ports } = setup();

    await observeVerb(ports, 'capture-result', async () => ({
      isError: true,
      body: { reason: 'capture_binding_mismatch' },
    }));

    expect(events[0]).toMatchObject({ verb: 'capture-result', outcome: 'error', reason: 'capture_binding_mismatch' });
  });

  it('reports a thrown error as a threw event without its message and rethrows it', async () => {
    const { events, ports } = setup();
    const boom = new Error('secret path /home/x/y');

    await expect(
      observeVerb(ports, 'start', async () => {
        throw boom;
      }),
    ).rejects.toBe(boom);
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ verb: 'start', outcome: 'threw' });
    expect(JSON.stringify(events)).not.toContain('secret');
  });

  it('reports a verb name that is not shaped like one as unknown, so free text cannot ride in it', async () => {
    const { events, ports } = setup();

    await observeVerb(ports, 'Delete /etc/passwd now', async () => ({ isError: false, body: {} }));

    expect(events[0]?.verb).toBe('unknown');
  });
});
