import { PASSIVE_IMAGE_SIGNATURES } from '#assessment/domain/passive-content/passive-content.constants.ts';
import { startsWithBytes } from '#assessment/domain/passive-content/starts-with-bytes/starts-with-bytes.ts';

export const hasPassiveImageSignature = (content: Uint8Array): boolean =>
  PASSIVE_IMAGE_SIGNATURES.some((signature) => startsWithBytes(content, signature));
