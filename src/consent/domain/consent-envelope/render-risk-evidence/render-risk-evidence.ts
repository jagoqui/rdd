import type {
  ConsentCatalog,
  ConsentEvidenceCatalog,
} from '#consent/domain/consent-envelope/consent-catalog/consent-catalog.model.ts';
import type { ConsentReasonInput, ConsentRisk } from '#consent/domain/consent-envelope/consent-envelope.model.ts';
import { readReasonSignal } from '#consent/domain/consent-envelope/read-reason-signal/read-reason-signal.ts';

const hasText = (value: string | undefined): value is string => value !== undefined && value.trim() !== '';

const subjectOf = (reason: ConsentReasonInput, evidence: ConsentEvidenceCatalog): string => {
  if (reason.code === 'hot_path') {
    const signal = readReasonSignal(reason);
    return (signal === undefined ? undefined : evidence.signalSubjects[signal]) ?? evidence.unknownSignal;
  }
  return evidence.codeSubjects[reason.code] ?? reason.code;
};

const phraseOf = (reason: ConsentReasonInput, evidence: ConsentEvidenceCatalog): string => {
  const { path, detail } = reason;
  if (reason.code === 'empty_content') {
    return hasText(path) ? `${path}, ${evidence.emptyFile}` : evidence.emptyFile;
  }
  const subject = subjectOf(reason, evidence);
  const described = reason.code === 'agent_escalation' && hasText(detail) ? `${subject}: ${detail}` : subject;
  return hasText(path) ? `${described} ${evidence.inPath} ${path}` : described;
};

export const renderRiskEvidence = (
  risk: ConsentRisk,
  reasons: ReadonlyArray<ConsentReasonInput>,
  { evidence }: ConsentCatalog,
): ReadonlyArray<string> => {
  const phrases = reasons.map((reason) => phraseOf(reason, evidence));
  return risk === 'medium' ? [evidence.mediumNotice, ...phrases] : phrases;
};
