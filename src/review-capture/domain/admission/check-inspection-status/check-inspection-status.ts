import type { Rejection } from '#review-capture/domain/admission/admission.model.ts';
import { reject } from '#review-capture/domain/admission/reject/reject.ts';
import type { Inspection } from '#review-capture/domain/review-finding/review-finding.model.ts';

export const checkInspectionStatus = ({ status, reason }: Inspection): Rejection | undefined =>
  status === 'completed'
    ? undefined
    : reject(status, `inspection.status is not completed: ${reason ?? 'no reason given'}`);
