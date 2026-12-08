import { classifyReasonCategory } from '#consent/domain/consent-envelope/classify-reason-category/classify-reason-category.ts';
import type {
  ConsentCatalog,
  ConsentCatalogAnswer,
} from '#consent/domain/consent-envelope/consent-catalog/consent-catalog.model.ts';
import { CONSENT_CATALOGS } from '#consent/domain/consent-envelope/consent-catalog/consent-catalogs.constants.ts';
import {
  CONSENT_ARGUMENT,
  CONSENT_CONTRACT_ID,
  CONSENT_SCHEMA_ID,
  OFF_PATH_ARGUMENTS,
  OFF_PATH_OPERATION,
  START_OPERATION,
} from '#consent/domain/consent-envelope/consent-envelope.constants.ts';
import type {
  ConsentAnswer,
  ConsentChoice,
  ConsentEnvelope,
  ConsentEnvelopeInput,
  ConsentOffPath,
} from '#consent/domain/consent-envelope/consent-envelope.model.ts';
import { renderRiskEvidence } from '#consent/domain/consent-envelope/render-risk-evidence/render-risk-evidence.ts';
import { buildTransition } from '#shared/domain/transition/build-transition/build-transition.ts';

const buildChoice = (
  answer: ConsentAnswer,
  { label, effect }: ConsentCatalogAnswer,
  { startArguments }: ConsentEnvelopeInput,
): ConsentChoice => ({
  answer,
  label,
  effect,
  invocation: buildTransition(START_OPERATION, [...startArguments, { name: CONSENT_ARGUMENT, value: answer }]),
});

const buildOffPath = ({ offPathNote }: ConsentCatalog): ConsentOffPath => {
  const invocation = buildTransition(OFF_PATH_OPERATION, OFF_PATH_ARGUMENTS);
  return { note: offPathNote.replace('{command}', invocation.command), invocation };
};

export const buildConsentEnvelope = (input: ConsentEnvelopeInput): ConsentEnvelope => {
  const catalog = CONSENT_CATALOGS[input.locale];
  return {
    schema: CONSENT_SCHEMA_ID,
    contract: CONSENT_CONTRACT_ID,
    operation: START_OPERATION,
    action: 'consent_required',
    blocking: true,
    locale: input.locale,
    ...(input.localeFallback ? { locale_fallback: true } : {}),
    risk_level: input.risk,
    changed_paths: input.changedPaths,
    changed_lines: input.changedLines,
    headline: catalog.headline,
    reason: catalog.reasons[classifyReasonCategory(input.reasons)],
    value: catalog.value,
    risk_evidence: renderRiskEvidence(input.risk, input.reasons, catalog),
    choices: [buildChoice('granted', catalog.granted, input), buildChoice('declined', catalog.declined, input)],
    off_path: buildOffPath(catalog),
  };
};
