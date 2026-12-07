import { UNAVAILABLE_INSPECTION_PHRASES } from '#review-capture/domain/lens-result/lens-result.constants.ts';

export const evidenceReportsUnavailableInspection = (text: string): boolean => {
  const normalized = text.split(/\s+/).filter(Boolean).join(' ').toLowerCase();
  return UNAVAILABLE_INSPECTION_PHRASES.some((phrase) => normalized.includes(phrase));
};
