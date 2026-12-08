import { THROWN_ERROR_CODES } from '#review-command/domain/failure-envelope/failure-envelope.constants.ts';
import type { FailureCode } from '#review-command/domain/failure-envelope/failure-envelope.model.ts';

export const failureCodeOfError = (error: unknown): FailureCode => {
  const code = error instanceof Error && 'code' in error ? error.code : undefined;
  return THROWN_ERROR_CODES.find((known) => known === code) ?? 'internal_error';
};
