import {
  MAX_SIMILARITY_SCORE,
  MINIMUM_RENAME_SCORE,
} from '#review-capture/domain/candidate-context/candidate-context.constants.ts';
import { chunkWeights } from '#review-capture/domain/candidate-context/chunk-weights/chunk-weights.ts';
import { isBinaryContent } from '#review-capture/domain/diff/is-binary-content/is-binary-content.ts';

const cannotReachMinimum = (largest: number, smallest: number): boolean =>
  largest === 0 ||
  (largest - smallest) * MAX_SIMILARITY_SCORE > largest * (MAX_SIMILARITY_SCORE - MINIMUM_RENAME_SCORE);

export const similarityScore = (source: Uint8Array, target: Uint8Array): number => {
  const largest = Math.max(source.length, target.length);
  if (cannotReachMinimum(largest, Math.min(source.length, target.length))) {
    return 0;
  }
  const sourceWeights = chunkWeights(source, !isBinaryContent(source));
  const targetWeights = chunkWeights(target, !isBinaryContent(target));
  let shared = 0;
  for (const [chunk, weight] of sourceWeights) {
    shared += Math.min(weight, targetWeights.get(chunk) ?? 0);
  }
  return Math.floor((shared * MAX_SIMILARITY_SCORE) / largest);
};
