import type { TelemetryEvent } from '#telemetry/domain/telemetry-event/telemetry-event.model.ts';
import { createOtlpHttpSink } from '#telemetry/infrastructure/otlp-http-sink/otlp-http-sink.adapter.ts';

const event: TelemetryEvent = { verb: 'status', outcome: 'ok', durationMs: 7, startedAt: new Date(0) };

const setup = (
  env: Record<string, string | undefined>,
  reply: () => Promise<Response> = async () => new Response(),
) => {
  const calls: Array<{ url: string; init: RequestInit }> = [];
  const fetchStub = vi.fn<typeof fetch>(async (url, init) => {
    calls.push({ url: String(url), init: init ?? {} });
    return reply();
  });
  return { calls, sink: createOtlpHttpSink({ env, fetch: fetchStub }) };
};

describe('createOtlpHttpSink', () => {
  it.each([[{}], [{ OTEL_EXPORTER_OTLP_ENDPOINT: '' }], [{ OTEL_EXPORTER_OTLP_ENDPOINT: 'not a url' }]])(
    'emits nothing without a usable collector (%j)',
    (env) => {
      const { calls, sink } = setup(env);

      sink.emit(event);

      expect(calls).toEqual([]);
    },
  );

  it.each(['ftp://collector:4318', 'http://user:pw@collector:4318'])('refuses %s as a collector', (endpoint) => {
    const { calls, sink } = setup({ OTEL_EXPORTER_OTLP_ENDPOINT: endpoint });

    sink.emit(event);

    expect(calls).toEqual([]);
  });

  it('posts one logs and one metrics payload as JSON to the collector, without following redirects', () => {
    const { calls, sink } = setup({ OTEL_EXPORTER_OTLP_ENDPOINT: 'http://collector:4318/' });

    sink.emit(event);

    expect(calls.map(({ url }) => url)).toEqual(['http://collector:4318/v1/logs', 'http://collector:4318/v1/metrics']);
    expect(calls[0]?.init).toMatchObject({
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      redirect: 'error',
    });
    expect(JSON.parse(String(calls[1]?.init.body))).toHaveProperty('resourceMetrics');
  });

  it('never throws or rejects when the collector is down', async () => {
    const { sink } = setup({ OTEL_EXPORTER_OTLP_ENDPOINT: 'http://collector:4318' }, async () => {
      throw new Error('ECONNREFUSED');
    });

    expect(() => sink.emit(event)).not.toThrow();
    await new Promise((done) => setImmediate(done));
  });

  it('posts a role event as one logs and one metrics payload', () => {
    const { calls, sink } = setup({ OTEL_EXPORTER_OTLP_ENDPOINT: 'http://collector:4318' });

    sink.emitRole({
      role: 'lens',
      backend: 'llm_api',
      model: 'gpt-5.1',
      outcome: 'ok',
      contextBytes: 10,
      durationMs: 5,
      startedAt: new Date(0),
    });

    expect(calls.map(({ url }) => url)).toEqual(['http://collector:4318/v1/logs', 'http://collector:4318/v1/metrics']);
    expect(String(calls[0]?.init.body)).toContain('rdd.role');
  });

  it('reports no role event without a collector', () => {
    const { calls, sink } = setup({});

    sink.emitRole({
      role: 'lens',
      backend: 'llm_api',
      model: 'm',
      outcome: 'ok',
      contextBytes: 1,
      durationMs: 1,
      startedAt: new Date(0),
    });

    expect(calls).toEqual([]);
  });
});
