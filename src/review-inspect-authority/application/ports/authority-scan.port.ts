import type { InspectedRecord } from '#review-inspect-authority/domain/inspect-edges/inspect-edges.model.ts';

export type ScannedState = 'loaded' | 'missing' | 'unreadable' | 'malformed' | 'foreign';

// A loaded entry carries the decoded record the scan read from it; a damaged one carries nothing.
export interface ScannedEntry<Record = InspectedRecord> {
  readonly name: string;
  readonly state: ScannedState;
  readonly record?: Record;
}

// Read-only view of the authority store: it takes no lock and never writes, so a damaged entry is reported, not fixed.
export interface AuthorityScan {
  readonly repositoryRoot: string;
  readonly scan: () => Promise<ReadonlyArray<ScannedEntry>>;
}
