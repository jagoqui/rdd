export interface OtlpAttribute {
  readonly key: string;
  readonly value: { readonly stringValue: string } | { readonly intValue: string };
}

export interface OtlpResource {
  readonly attributes: ReadonlyArray<OtlpAttribute>;
}

export interface OtlpLogsPayload {
  readonly resourceLogs: ReadonlyArray<{
    readonly resource: OtlpResource;
    readonly scopeLogs: ReadonlyArray<{
      readonly scope: { readonly name: string };
      readonly logRecords: ReadonlyArray<{
        readonly timeUnixNano: string;
        readonly severityText: string;
        readonly body: { readonly stringValue: string };
        readonly attributes: ReadonlyArray<OtlpAttribute>;
      }>;
    }>;
  }>;
}

export interface OtlpMetricsPayload {
  readonly resourceMetrics: ReadonlyArray<{
    readonly resource: OtlpResource;
    readonly scopeMetrics: ReadonlyArray<{
      readonly scope: { readonly name: string };
      readonly metrics: ReadonlyArray<{
        readonly name: string;
        readonly unit: string;
        readonly gauge: {
          readonly dataPoints: ReadonlyArray<{
            readonly timeUnixNano: string;
            readonly asInt: string;
            readonly attributes: ReadonlyArray<OtlpAttribute>;
          }>;
        };
      }>;
    }>;
  }>;
}
