export interface TerminalConsumptionRecorder {
  readonly record: (consumption: { readonly identity: string; readonly lineage: string }) => Promise<void>;
}
