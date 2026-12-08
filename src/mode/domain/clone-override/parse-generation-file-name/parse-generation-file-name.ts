import { MAX_GENERATION } from '#mode/domain/clone-override/clone-override.constants.ts';

const GENERATION_FILE = /^gen-(\d{10})\.json$/;

export const parseGenerationFileName = (name: string): number | undefined => {
  const digits = GENERATION_FILE.exec(name)?.[1];
  const generation = Number(digits);
  return generation >= 1 && generation <= MAX_GENERATION ? generation : undefined;
};
