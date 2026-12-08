import type { GATE_NAMES } from '#review-validate/domain/gate-name/gate-name.constants.ts';

export type GateName = (typeof GATE_NAMES)[number];
