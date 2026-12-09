import type { TelemetrySink } from '#telemetry/application/ports/telemetry-sink.port.ts';
import {
  toLogsPayload,
  toMetricsPayload,
  toRoleLogsPayload,
  toRoleMetricsPayload,
} from '#telemetry/domain/otlp-payload/to-otlp-payload.ts';
import {
  ENDPOINT_ENV,
  EXPORT_TIMEOUT_MS,
  LOGS_PATH,
  METRICS_PATH,
} from '#telemetry/infrastructure/otlp-http-sink/otlp-http-sink.constants.ts';
import type { OtlpHttpSinkOptions } from '#telemetry/infrastructure/otlp-http-sink/otlp-http-sink.model.ts';

const NOOP: TelemetrySink = { emit: () => undefined, emitRole: () => undefined };

// Only a plain http(s) base URL without credentials is a collector; anything else means "not configured".
const collectorBase = (raw: string | undefined): string | undefined => {
  if (raw === undefined || raw.trim() === '') {
    return undefined;
  }
  try {
    const url = new URL(raw.trim());
    const plain = (url.protocol === 'http:' || url.protocol === 'https:') && url.username === '' && url.password === '';
    return plain ? url.href.replace(/\/+$/, '') : undefined;
  } catch {
    return undefined;
  }
};

// RF-O2: with no collector configured nothing is emitted and nothing is opened.
export const createOtlpHttpSink = ({ env, fetch }: OtlpHttpSinkOptions): TelemetrySink => {
  const base = collectorBase(env[ENDPOINT_ENV]);
  if (base === undefined) {
    return NOOP;
  }
  const post = (path: string, payload: object): void => {
    // A slow or dead collector must never slow down or break a review verb.
    void fetch(`${base}${path}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'error',
      signal: AbortSignal.timeout(EXPORT_TIMEOUT_MS),
    }).then(
      () => undefined,
      () => undefined,
    );
  };
  return {
    emit: (event) => {
      post(LOGS_PATH, toLogsPayload(event));
      post(METRICS_PATH, toMetricsPayload(event));
    },
    emitRole: (event) => {
      post(LOGS_PATH, toRoleLogsPayload(event));
      post(METRICS_PATH, toRoleMetricsPayload(event));
    },
  };
};
