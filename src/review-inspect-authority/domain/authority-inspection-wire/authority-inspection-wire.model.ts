import type { ENTRY_PROBLEMS } from '#review-inspect-authority/domain/authority-inspection-wire/authority-inspection-wire.constants.ts';

export type EntryProblem = (typeof ENTRY_PROBLEMS)[keyof typeof ENTRY_PROBLEMS];

export interface InspectionTotals {
  readonly compact_entries: number;
  readonly loaded_entries: number;
  readonly edges: number;
  readonly valid_edges: number;
  readonly invalid_edges: number;
  readonly entry_diagnostics: number;
}

export interface EntryDiagnostic {
  readonly lineage_id: string;
  readonly problem: EntryProblem;
}

// `edges` and `sanctioned_exits` stay empty until `recover` creates successor lineages: today no recovery edge exists.
export interface AuthorityInspectionWire {
  readonly schema: 'rdd.review-authority-inspection/v1';
  readonly operation: 'review/inspect-authority';
  readonly repository_root: string;
  readonly complete: boolean;
  readonly valid: boolean;
  readonly totals: InspectionTotals;
  readonly edges: ReadonlyArray<never>;
  readonly entry_diagnostics: ReadonlyArray<EntryDiagnostic>;
  readonly sanctioned_exits: ReadonlyArray<never>;
}
