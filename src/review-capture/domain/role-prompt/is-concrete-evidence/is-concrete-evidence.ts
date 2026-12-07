import { PLACEHOLDER_EVIDENCE } from '#review-capture/domain/role-prompt/role-prompt.constants.ts';

export const isConcreteEvidence = (value: string): boolean => {
  const normalized = value.trim().toLowerCase();
  return normalized !== '' && !PLACEHOLDER_EVIDENCE.includes(normalized);
};
