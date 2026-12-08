import { toLogsPayload, toMetricsPayload } from '#telemetry/domain/otlp-payload/to-otlp-payload.ts';
import type { TelemetryEvent } from '#telemetry/domain/telemetry-event/telemetry-event.model.ts';

const event: TelemetryEvent = {
  verb: 'start',
  outcome: 'error',
  reason: 'reviewer_credential_missing',
  durationMs: 42,
  startedAt: new Date('2026-12-08T10:00:00.000Z'),
};

describe('toLogsPayload', () => {
  it('maps the event to one OTLP log record with 64-bit values as strings', () => {
    const [record] = toLogsPayload(event).resourceLogs[0]?.scopeLogs[0]?.logRecords ?? [];

    expect(record).toEqual({
      timeUnixNano: '1796724000000000000',
      severityText: 'WARN',
      body: { stringValue: 'rdd.verb' },
      attributes: [
        { key: 'rdd.verb', value: { stringValue: 'start' } },
        { key: 'rdd.outcome', value: { stringValue: 'error' } },
        { key: 'rdd.reason', value: { stringValue: 'reviewer_credential_missing' } },
        { key: 'rdd.duration_ms', value: { intValue: '42' } },
      ],
    });
  });

  it('omits the reason when there is none and reports ok as INFO', () => {
    const { reason: _reason, ...ok } = event;
    const [record] = toLogsPayload({ ...ok, outcome: 'ok' }).resourceLogs[0]?.scopeLogs[0]?.logRecords ?? [];

    expect(record?.severityText).toBe('INFO');
    expect(record?.attributes.map(({ key }) => key)).toEqual(['rdd.verb', 'rdd.outcome', 'rdd.duration_ms']);
  });

  it('carries only the service name as resource and no free text', () => {
    expect(JSON.stringify(toLogsPayload(event))).not.toMatch(/prompt|diff|finding/);
    expect(toLogsPayload(event).resourceLogs[0]?.resource.attributes).toEqual([
      { key: 'service.name', value: { stringValue: 'rdd-mcp' } },
    ]);
  });
});

describe('toMetricsPayload', () => {
  it('maps the duration to a gauge in ms keyed by verb, outcome and reason', () => {
    const [metric] = toMetricsPayload(event).resourceMetrics[0]?.scopeMetrics[0]?.metrics ?? [];

    expect(metric?.name).toBe('rdd.verb.duration');
    expect(metric?.unit).toBe('ms');
    expect(metric?.gauge.dataPoints[0]).toEqual({
      timeUnixNano: '1796724000000000000',
      asInt: '42',
      attributes: [
        { key: 'rdd.verb', value: { stringValue: 'start' } },
        { key: 'rdd.outcome', value: { stringValue: 'error' } },
        { key: 'rdd.reason', value: { stringValue: 'reviewer_credential_missing' } },
      ],
    });
  });
});
