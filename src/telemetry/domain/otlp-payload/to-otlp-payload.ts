import {
  DURATION_METRIC,
  EVENT_NAME,
  ROLE_CONTEXT_BYTES_METRIC,
  ROLE_DURATION_METRIC,
  ROLE_EVENT_NAME,
  ROLE_INPUT_TOKENS_METRIC,
  ROLE_OUTPUT_TOKENS_METRIC,
  SCOPE_NAME,
  SERVICE_NAME,
} from '#telemetry/domain/otlp-payload/otlp-payload.constants.ts';
import type {
  OtlpAttribute,
  OtlpLogsPayload,
  OtlpMetricsPayload,
  OtlpResource,
} from '#telemetry/domain/otlp-payload/otlp-payload.model.ts';
import type { RoleTelemetryEvent, TelemetryEvent } from '#telemetry/domain/telemetry-event/telemetry-event.model.ts';

const NANOS_PER_MILLI = 1_000_000n;

const RESOURCE: OtlpResource = { attributes: [{ key: 'service.name', value: { stringValue: SERVICE_NAME } }] };

const text = (key: string, value: string): OtlpAttribute => ({ key, value: { stringValue: value } });

const whole = (key: string, value: number): OtlpAttribute => ({ key, value: { intValue: String(value) } });

const optionalText = (key: string, value: string | undefined): ReadonlyArray<OtlpAttribute> =>
  value === undefined ? [] : [text(key, value)];

const optionalWhole = (key: string, value: number | undefined): ReadonlyArray<OtlpAttribute> =>
  value === undefined ? [] : [whole(key, value)];

const nanosOf = (at: Date): string => String(BigInt(at.getTime()) * NANOS_PER_MILLI);

const logsPayload = (
  at: Date,
  name: string,
  severity: 'INFO' | 'WARN',
  attributes: ReadonlyArray<OtlpAttribute>,
): OtlpLogsPayload => ({
  resourceLogs: [
    {
      resource: RESOURCE,
      scopeLogs: [
        {
          scope: { name: SCOPE_NAME },
          logRecords: [{ timeUnixNano: nanosOf(at), severityText: severity, body: { stringValue: name }, attributes }],
        },
      ],
    },
  ],
});

interface Gauge {
  readonly name: string;
  readonly unit: string;
  readonly value: number;
}

const metricsPayload = (
  at: Date,
  gauges: ReadonlyArray<Gauge>,
  attributes: ReadonlyArray<OtlpAttribute>,
): OtlpMetricsPayload => ({
  resourceMetrics: [
    {
      resource: RESOURCE,
      scopeMetrics: [
        {
          scope: { name: SCOPE_NAME },
          metrics: gauges.map(({ name, unit, value }) => ({
            name,
            unit,
            gauge: { dataPoints: [{ timeUnixNano: nanosOf(at), asInt: String(value), attributes }] },
          })),
        },
      ],
    },
  ],
});

const verbAttributes = ({ verb, outcome, reason }: TelemetryEvent): ReadonlyArray<OtlpAttribute> => [
  text('rdd.verb', verb),
  text('rdd.outcome', outcome),
  ...optionalText('rdd.reason', reason),
];

const roleAttributes = ({
  role,
  backend,
  model,
  outcome,
  reason,
}: RoleTelemetryEvent): ReadonlyArray<OtlpAttribute> => [
  text('rdd.role', role),
  text('rdd.backend', backend),
  text('rdd.model', model),
  text('rdd.outcome', outcome),
  ...optionalText('rdd.reason', reason),
];

// OTLP/HTTP JSON, hand built: 64-bit integers travel as strings, per the OTLP JSON mapping.
export const toLogsPayload = (event: TelemetryEvent): OtlpLogsPayload =>
  logsPayload(event.startedAt, EVENT_NAME, event.outcome === 'ok' ? 'INFO' : 'WARN', [
    ...verbAttributes(event),
    whole('rdd.duration_ms', event.durationMs),
  ]);

export const toMetricsPayload = (event: TelemetryEvent): OtlpMetricsPayload =>
  metricsPayload(
    event.startedAt,
    [{ name: DURATION_METRIC, unit: 'ms', value: event.durationMs }],
    verbAttributes(event),
  );

export const toRoleLogsPayload = (event: RoleTelemetryEvent): OtlpLogsPayload =>
  logsPayload(event.startedAt, ROLE_EVENT_NAME, event.outcome === 'ok' ? 'INFO' : 'WARN', [
    ...roleAttributes(event),
    whole('rdd.context_bytes', event.contextBytes),
    ...optionalWhole('rdd.tokens.input', event.inputTokens),
    ...optionalWhole('rdd.tokens.output', event.outputTokens),
    whole('rdd.duration_ms', event.durationMs),
  ]);

export const toRoleMetricsPayload = (event: RoleTelemetryEvent): OtlpMetricsPayload =>
  metricsPayload(
    event.startedAt,
    [
      { name: ROLE_DURATION_METRIC, unit: 'ms', value: event.durationMs },
      { name: ROLE_CONTEXT_BYTES_METRIC, unit: 'By', value: event.contextBytes },
      ...(event.inputTokens === undefined
        ? []
        : [{ name: ROLE_INPUT_TOKENS_METRIC, unit: '{token}', value: event.inputTokens }]),
      ...(event.outputTokens === undefined
        ? []
        : [{ name: ROLE_OUTPUT_TOKENS_METRIC, unit: '{token}', value: event.outputTokens }]),
    ],
    roleAttributes(event),
  );
