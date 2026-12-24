export type ScannedState = 'loaded' | 'missing' | 'unreadable' | 'malformed' | 'foreign';

export interface ScannedEntry {
  readonly name: string;
  readonly state: ScannedState;
}

// Read-only view of the authority store: it takes no lock and never writes, so a damaged entry is reported, not fixed.
export interface AuthorityScan {
  readonly repositoryRoot: string;
  readonly scan: () => Promise<ReadonlyArray<ScannedEntry>>;
}
