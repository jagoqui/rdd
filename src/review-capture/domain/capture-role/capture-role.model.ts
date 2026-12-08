import type { CAPTURE_ROLES } from '#review-capture/domain/capture-role/capture-role.constants.ts';

export type CaptureRole = (typeof CAPTURE_ROLES)[number];
