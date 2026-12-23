import type { ConsentLocale } from '#consent/domain/consent-locale/consent-locale.model.ts';
import type { CURRENT_CONTRACT } from '#shared/domain/contract-registry/contract-registry.constants.ts';
import type { TransitionCommand } from '#shared/domain/transition/transition.model.ts';

export type ConsentRisk = 'medium' | 'high';

export type ConsentAnswer = 'granted' | 'declined';

export interface ConsentReasonInput {
  readonly code: string;
  readonly path?: string;
  readonly detail?: string;
}

export interface ConsentStartArgument {
  readonly name: string;
  readonly value: string;
}

export interface ConsentEnvelopeInput {
  readonly locale: ConsentLocale;
  readonly localeFallback: boolean;
  readonly risk: ConsentRisk;
  readonly reasons: ReadonlyArray<ConsentReasonInput>;
  readonly changedPaths: number;
  readonly changedLines: number;
  readonly startArguments: ReadonlyArray<ConsentStartArgument>;
}

export interface ConsentChoice {
  readonly answer: ConsentAnswer;
  readonly label: string;
  readonly effect: string;
  readonly invocation: TransitionCommand;
}

export interface ConsentOffPath {
  readonly note: string;
  readonly invocation: TransitionCommand;
}

export interface ConsentEnvelope {
  readonly schema: 'rdd.review-integration.consent/v3';
  readonly contract: typeof CURRENT_CONTRACT;
  readonly operation: 'review.start';
  readonly action: 'consent_required';
  readonly blocking: true;
  readonly locale: ConsentLocale;
  readonly locale_fallback?: true;
  readonly risk_level: ConsentRisk;
  readonly changed_paths: number;
  readonly changed_lines: number;
  readonly headline: string;
  readonly reason: string;
  readonly value: string;
  readonly risk_evidence: ReadonlyArray<string>;
  readonly choices: readonly [ConsentChoice, ConsentChoice];
  readonly off_path: ConsentOffPath;
}
