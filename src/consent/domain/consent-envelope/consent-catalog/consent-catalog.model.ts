export type ConsentReasonCategory = 'security' | 'execution' | 'behavior';

export interface ConsentCatalogAnswer {
  readonly label: string;
  readonly effect: string;
}

export interface ConsentEvidenceCatalog {
  readonly mediumNotice: string;
  readonly inPath: string;
  readonly emptyFile: string;
  readonly unknownSignal: string;
  readonly codeSubjects: Readonly<Record<string, string>>;
  readonly signalSubjects: Readonly<Record<string, string>>;
}

export interface ConsentCatalog {
  readonly headline: string;
  readonly value: string;
  readonly reasons: Readonly<Record<ConsentReasonCategory, string>>;
  readonly granted: ConsentCatalogAnswer;
  readonly declined: ConsentCatalogAnswer;
  readonly offPathNote: string;
  readonly evidence: ConsentEvidenceCatalog;
}
