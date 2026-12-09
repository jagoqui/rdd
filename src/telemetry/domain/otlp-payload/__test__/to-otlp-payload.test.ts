import {
  toLogsPayload,
  toMetricsPayload,
  toRoleLogsPayload,
  toRoleMetricsPayload,
} from '#telemetry/domain/otlp-payload/to-otlp-payload.ts';
import type { RoleTelemetryEvent, TelemetryEvent } from '#telemetry/domain/telemetry-event/telemetry-event.model.ts';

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

const roleEvent: RoleTelemetryEvent = {
  role: 'lens',
  backend: 'llm_api',
  model: 'gpt-5.1',
  outcome: 'ok',
  contextBytes: 2048,
  inputTokens: 120,
  outputTokens: 30,
  durationMs: 900,
  startedAt: new Date('2026-12-08T10:00:00.000Z'),
};

describe('role payloads', () => {
  it('maps the role run to one OTLP log record with every content-free field', () => {
    const [record] = toRoleLogsPayload(roleEvent).resourceLogs[0]?.scopeLogs[0]?.logRecords ?? [];

    expect(record?.body).toEqual({ stringValue: 'rdd.role' });
    expect(record?.severityText).toBe('INFO');
    expect(record?.attributes).toEqual([
      { key: 'rdd.role', value: { stringValue: 'lens' } },
      { key: 'rdd.backend', value: { stringValue: 'llm_api' } },
      { key: 'rdd.model', value: { stringValue: 'gpt-5.1' } },
      { key: 'rdd.outcome', value: { stringValue: 'ok' } },
      { key: 'rdd.context_bytes', value: { intValue: '2048' } },
      { key: 'rdd.tokens.input', value: { intValue: '120' } },
      { key: 'rdd.tokens.output', value: { intValue: '30' } },
      { key: 'rdd.duration_ms', value: { intValue: '900' } },
    ]);
  });

  it('omits tokens and reason that are not known and reports a failure as WARN', () => {
    const { inputTokens: _i, outputTokens: _o, ...rest } = roleEvent;
    const [record] =
      toRoleLogsPayload({ ...rest, outcome: 'error', reason: 'timeout' }).resourceLogs[0]?.scopeLogs[0]?.logRecords ??
      [];

    expect(record?.severityText).toBe('WARN');
    expect(record?.attributes.map(({ key }) => key)).toEqual([
      'rdd.role',
      'rdd.backend',
      'rdd.model',
      'rdd.outcome',
      'rdd.reason',
      'rdd.context_bytes',
      'rdd.duration_ms',
    ]);
  });

  it('maps duration, context bytes and each token count to its own gauge', () => {
    const metrics = toRoleMetricsPayload(roleEvent).resourceMetrics[0]?.scopeMetrics[0]?.metrics ?? [];

    expect(metrics.map(({ name, unit, gauge }) => [name, unit, gauge.dataPoints[0]?.asInt])).toEqual([
      ['rdd.role.duration', 'ms', '900'],
      ['rdd.role.context_bytes', 'By', '2048'],
      ['rdd.role.tokens.input', '{token}', '120'],
      ['rdd.role.tokens.output', '{token}', '30'],
    ]);
    expect(metrics[0]?.gauge.dataPoints[0]?.attributes.map(({ key }) => key)).toEqual([
      'rdd.role',
      'rdd.backend',
      'rdd.model',
      'rdd.outcome',
    ]);
  });
});
