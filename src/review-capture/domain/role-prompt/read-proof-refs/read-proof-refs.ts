import { isConcreteEvidence } from '#review-capture/domain/role-prompt/is-concrete-evidence/is-concrete-evidence.ts';

const isConcreteText = (value: unknown): value is string => typeof value === 'string' && isConcreteEvidence(value);

export const readProofRefs = (value: unknown): ReadonlyArray<string> | undefined =>
  Array.isArray(value) && value.length > 0 && value.every(isConcreteText) ? value : undefined;
