import type { RiskReasonView } from '#review-start/domain/start-result/start-record.model.ts';

export interface ConsentComposeInput {
  readonly risk: 'medium' | 'high';
  readonly reasons: ReadonlyArray<RiskReasonView>;
  readonly changedPaths: number;
  readonly changedLines: number;
  readonly locale?: string;
  readonly startArguments: ReadonlyArray<{ readonly name: string; readonly value: string }>;
}

export interface ConsentPrompt {
  readonly schema: 'rdd.review-integration.consent/v3';
  readonly action: 'consent_required';
}

export interface ConsentComposer {
  readonly compose: (input: ConsentComposeInput) => ConsentPrompt;
}
