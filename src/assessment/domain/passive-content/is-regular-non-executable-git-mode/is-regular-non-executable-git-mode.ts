import { REGULAR_FILE_MODE } from '#assessment/domain/passive-content/passive-content.constants.ts';

export const isRegularNonExecutableGitMode = (mode: number | undefined): boolean =>
  mode === undefined || mode === REGULAR_FILE_MODE;
