import {
  DURATION_METRIC,
  EVENT_NAME,
  SCOPE_NAME,
  SERVICE_NAME,
} from '#telemetry/domain/otlp-payload/otlp-payload.constants.ts';
import type {
  OtlpAttribute,
  OtlpLogsPayload,
  OtlpMetricsPayload,
  OtlpResource,
} from '#telemetry/domain/otlp-payload/otlp-payload.model.ts';
import type { TelemetryEvent } from '#telemetry/domain/telemetry-event/telemetry-event.model.ts';

const NANOS_PER_MILLI = 1_000_000n;

const RESOURCE: OtlpResource = { attributes: [{ key: 'service.name', value: { stringValue: SERVICE_NAME } }] };

const attributesOf = ({ verb, outcome, reason, durationMs }: TelemetryEvent): ReadonlyArray<OtlpAttribute> => [
  { key: 'rdd.verb', value: { stringValue: verb } },
  { key: 'rdd.outcome', value: { stringValue: outcome } },
  ...(reason === undefined ? [] : [{ key: 'rdd.reason', value: { stringValue: reason } }]),
  { key: 'rdd.duration_ms', value: { intValue: String(durationMs) } },
];

const nanosOf = (at: Date): string => String(BigInt(at.getTime()) * NANOS_PER_MILLI);

// OTLP/HTTP JSON, hand built: 64-bit integers travel as strings, per the OTLP JSON mapping.
export const toLogsPayload = (event: TelemetryEvent): OtlpLogsPayload => ({
  resourceLogs: [
    {
      resource: RESOURCE,
      scopeLogs: [
        {
          scope: { name: SCOPE_NAME },
          logRecords: [
            {
              timeUnixNano: nanosOf(event.startedAt),
              severityText: event.outcome === 'ok' ? 'INFO' : 'WARN',
              body: { stringValue: EVENT_NAME },
              attributes: attributesOf(event),
            },
          ],
        },
      ],
    },
  ],
});

export const toMetricsPayload = (event: TelemetryEvent): OtlpMetricsPayload => ({
  resourceMetrics: [
    {
      resource: RESOURCE,
      scopeMetrics: [
        {
          scope: { name: SCOPE_NAME },
          metrics: [
            {
              name: DURATION_METRIC,
              unit: 'ms',
              gauge: {
                dataPoints: [
                  {
                    timeUnixNano: nanosOf(event.startedAt),
                    asInt: String(event.durationMs),
                    attributes: attributesOf(event).filter(({ key }) => key !== 'rdd.duration_ms'),
                  },
                ],
              },
            },
          ],
        },
      ],
    },
  ],
});
