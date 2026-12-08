import { GENERATION_DIGITS } from '#mode/domain/clone-override/clone-override.constants.ts';

export const generationFileName = (generation: number): string =>
  `gen-${String(generation).padStart(GENERATION_DIGITS, '0')}.json`;
