import { newRepository } from '#__test__/compose-review.harness.ts';
import { callReview, connect } from '#__test__/compose-server.fixture.ts';

const SCHEMA = 'rdd.review-status/v1';

const recordingFetch = () => {
  const calls: Array<{ url: string; body: string }> = [];
  const fetchStub = vi.fn<typeof fetch>(async (url, init) => {
    calls.push({ url: String(url), body: String(init?.body) });
    return new Response();
  });
  return { calls, fetchStub };
};

describe('verb telemetry of the server (RF-O1, RF-O2)', () => {
  it('emits nothing when no collector is configured', async () => {
    const { calls, fetchStub } = recordingFetch();
    const client = await connect(newRepository(), { fetch: fetchStub });

    await callReview(client, ['schema', `--name=${SCHEMA}`]);

    expect(calls).toEqual([]);
  });

  it('exports one content-free event and metric per verb call to the configured collector', async () => {
    const { calls, fetchStub } = recordingFetch();
    const client = await connect(newRepository(), {
      fetch: fetchStub,
      env: { OTEL_EXPORTER_OTLP_ENDPOINT: 'http://collector:4318' },
    });

    const result = await callReview(client, ['schema', `--name=${SCHEMA}`]);

    expect(result.isError).toBe(false);
    expect(calls.map(({ url }) => url)).toEqual(['http://collector:4318/v1/logs', 'http://collector:4318/v1/metrics']);
    const log = JSON.parse(calls[0]?.body ?? '{}');
    expect(log.resourceLogs[0].scopeLogs[0].logRecords[0].attributes).toEqual(
      expect.arrayContaining([
        { key: 'rdd.verb', value: { stringValue: 'schema' } },
        { key: 'rdd.outcome', value: { stringValue: 'ok' } },
      ]),
    );
    expect(calls[0]?.body).not.toContain(SCHEMA);
  });

  it('does not change the verb result when the collector is down', async () => {
    const failing = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('collector down'));
    const client = await connect(newRepository(), {
      fetch: failing,
      env: { OTEL_EXPORTER_OTLP_ENDPOINT: 'http://collector:4318' },
    });

    const result = await callReview(client, ['schema', `--name=${SCHEMA}`]);

    expect(result.isError).toBe(false);
  });
});
