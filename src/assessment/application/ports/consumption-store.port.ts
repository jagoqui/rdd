export interface ConsumptionStore {
  readonly isConsumed: (identity: string) => Promise<boolean>;
}
