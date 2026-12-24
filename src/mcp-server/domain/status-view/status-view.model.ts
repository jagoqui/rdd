export type StatusPhase = 'execute' | 'collect' | 'stop' | 'refused';

export interface PendingInputView {
  readonly role: string;
  readonly lens?: string;
  readonly order?: number;
}

// The only data the status view may show: everything else of a status result stays out of the iframe's markup.
export interface StatusView {
  readonly phase: StatusPhase;
  readonly reason: string;
  readonly description: string;
  readonly horizon?: 'partial' | 'terminal';
  readonly targetKind?: string;
  readonly pending: ReadonlyArray<PendingInputView>;
}
