import type { DiffStat } from '#assessment/domain/diff-stat/diff-stat.model.ts';
import { isPassiveContentCandidate } from '#assessment/domain/passive-content/is-passive-content-candidate/is-passive-content-candidate.ts';
import { isPassiveImageExtension } from '#assessment/domain/passive-content/is-passive-image-extension/is-passive-image-extension.ts';

// Images are binary by nature; any other binary entry or a mode-only change can never be proven passive.
export const isPassiveCandidateStat = (stat: DiffStat): boolean =>
  !stat.modeOnly && (!stat.binary || isPassiveImageExtension(stat.path)) && isPassiveContentCandidate(stat);
