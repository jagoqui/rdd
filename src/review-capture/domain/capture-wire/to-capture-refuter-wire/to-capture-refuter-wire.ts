import { CAPTURE_OPERATION_IDS } from '#review-capture/domain/capture-wire/capture-wire.constants.ts';
import type { CaptureWire, RoleCaptureOutcome } from '#review-capture/domain/capture-wire/capture-wire.model.ts';
import { toCaptureRoleWire } from '#review-capture/domain/capture-wire/to-capture-role-wire/to-capture-role-wire.ts';

export const toCaptureRefuterWire = (lineage: string, outcome: RoleCaptureOutcome): CaptureWire =>
  toCaptureRoleWire(CAPTURE_OPERATION_IDS.refuter, lineage, outcome);
