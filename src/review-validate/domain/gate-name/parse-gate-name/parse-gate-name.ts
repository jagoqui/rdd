import { GATE_NAMES } from '#review-validate/domain/gate-name/gate-name.constants.ts';
import type { GateName } from '#review-validate/domain/gate-name/gate-name.model.ts';

export const parseGateName = (value: string | undefined): GateName | undefined =>
  GATE_NAMES.find((gate) => gate === value);
