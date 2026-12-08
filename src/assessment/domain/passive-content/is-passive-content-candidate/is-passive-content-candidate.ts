import { isPassiveContentCandidatePath } from '#assessment/domain/passive-content/is-passive-content-candidate-path/is-passive-content-candidate-path.ts';
import { isRegularNonExecutableGitMode } from '#assessment/domain/passive-content/is-regular-non-executable-git-mode/is-regular-non-executable-git-mode.ts';

export const isPassiveContentCandidate = (stat: {
  readonly path: string;
  readonly oldMode: number | undefined;
  readonly newMode: number | undefined;
}): boolean =>
  isPassiveContentCandidatePath(stat.path) &&
  isRegularNonExecutableGitMode(stat.oldMode) &&
  isRegularNonExecutableGitMode(stat.newMode);
