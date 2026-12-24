import { realpath } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';

import type { AssessPorts } from '#assessment/application/assess-candidate/assess-candidate.model.ts';
import { createTerminalConsumptionStore } from '#assessment/infrastructure/terminal-consumption-store/terminal-consumption-store.adapter.ts';
import { createTreeObjectReader } from '#assessment/infrastructure/tree-object-reader/tree-object-reader.adapter.ts';
import type { GlobalExcludesEnvironment } from '#compose.model.ts';
import { createBoundaryHistory } from '#compose-boundary-history.ts';
import { createCandidateSource } from '#compose-candidate-source.ts';
import { resolveGlobalExcludeFiles } from '#compose-global-excludes.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

export const canonicalWorktreePath = (worktree: string): Promise<string> => realpath(worktree).catch(() => worktree);

// Composition root for `assess`: it is the only place that joins the assessment and snapshot capabilities.
export const createAssessmentPorts = async (
  fs: RepositoryFs,
  requestedWorktree: string,
  environment: GlobalExcludesEnvironment = { env: process.env, homeDir: homedir() },
): Promise<AssessPorts> => {
  const worktree = await canonicalWorktreePath(requestedWorktree);
  const repository = createRepositoryPorts({ fs });
  const layout = await repository.layoutReader.discover(worktree, []);
  const objects = repository.openObjectDatabase(layout.commonDir, DEFAULT_NAMESPACE);

  const reader = createTreeObjectReader(objects);

  const consumption = createTerminalConsumptionStore({
    fs,
    reviewTransactionsDir: join(layout.commonDir, DEFAULT_NAMESPACE, 'review-transactions'),
    repositoryRoot: layout.worktree,
  });

  return {
    candidates: createCandidateSource({
      repository,
      objects,
      reader,
      fs,
      worktree,
      gitDir: layout.gitDir,
      commonDir: layout.commonDir,
      globalExcludeFiles: await resolveGlobalExcludeFiles(repository.layoutReader, worktree, environment),
    }),
    consumption,
    history: createBoundaryHistory({
      fs,
      objects,
      gitDir: layout.gitDir,
      commonDir: layout.commonDir,
      consumption,
    }),
    objects: reader,
  };
};
