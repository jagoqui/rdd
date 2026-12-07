import type { Rejection } from '#review-capture/domain/admission/admission.model.ts';
import { reject } from '#review-capture/domain/admission/reject/reject.ts';
import type { LensResult } from '#review-capture/domain/lens-result/lens-result.model.ts';

export const checkResultEcho = (
  { subjectHash, lens }: LensResult,
  boundSubjectHash: string,
  boundLens: string,
): Rejection | undefined => {
  if (subjectHash !== undefined && subjectHash !== boundSubjectHash) {
    return reject('binding_mismatch', 'subject_hash echo differs from the bound subject');
  }
  if (lens !== undefined && lens !== boundLens) {
    return reject('binding_mismatch', `lens echo ${lens} differs from the bound lens ${boundLens}`);
  }
  return undefined;
};
