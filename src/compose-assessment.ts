import { realpath } from 'node:fs/promises';
import { join } from 'node:path';

import type { AssessPorts } from '#assessment/application/assess-candidate/assess-candidate.model.ts';
import type { CandidateRequest, CandidateResolution } from '#assessment/application/ports/candidate-source.port.ts';
import { listChangedEntries } from '#assessment/application/read-candidate-changes/list-changed-entries/list-changed-entries.ts';
import { createTerminalConsumptionStore } from '#assessment/infrastructure/terminal-consumption-store/terminal-consumption-store.adapter.ts';
import { createTreeObjectReader } from '#assessment/infrastructure/tree-object-reader/tree-object-reader.adapter.ts';
import { baseDiffIdentity, createBoundaryHistory } from '#compose-boundary-history.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import type { ObjectDatabase } from '#snapshot/application/ports/object-database.port.ts';
import { readCommitTree } from '#snapshot/application/read-commit-tree/read-commit-tree.ts';
import { resolveHeadCommit } from '#snapshot/application/resolve-head-commit/resolve-head-commit.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

const FULL_OBJECT_ID = /^[0-9a-f]{40}$/u;
const REF_PREFIXES = ['', 'refs/heads/', 'refs/tags/', 'refs/remotes/'];

const resolveBaseCommit = async (
  objects: Pick<ObjectDatabase, 'resolveRef'>,
  commonDir: string,
  baseRef: string,
): Promise<string | undefined> => {
  if (FULL_OBJECT_ID.test(baseRef)) {
    return baseRef;
  }
  for (const prefix of REF_PREFIXES) {
    const found = await objects.resolveRef(commonDir, `${prefix}${baseRef}`);
    if (found !== undefined) {
      return found;
    }
  }
  return undefined;
};

export const canonicalWorktreePath = (worktree: string): Promise<string> => realpath(worktree).catch(() => worktree);

// Composition root for `assess`: it is the only place that joins the assessment and snapshot capabilities.
export const createAssessmentPorts = async (fs: RepositoryFs, requestedWorktree: string): Promise<AssessPorts> => {
  const worktree = await canonicalWorktreePath(requestedWorktree);
  const repository = createRepositoryPorts({ fs });
  const layout = await repository.layoutReader.discover(worktree, []);
  const objects = repository.openObjectDatabase(layout.commonDir, DEFAULT_NAMESPACE);

  const reader = createTreeObjectReader(objects);

  const resolveBaseDiff = async (baseRef: string, committedOnly: boolean): Promise<CandidateResolution> => {
    const baseCommit = await resolveBaseCommit(objects, layout.commonDir, baseRef);
    const headCommit = await resolveHeadCommit(fs, objects, layout.gitDir, layout.commonDir);
    if (baseCommit === undefined || headCommit === undefined) {
      return { kind: 'refused', reason: 'base_ref_unresolvable' };
    }
    const candidateTree = await readCommitTree(objects, headCommit);
    if (!committedOnly && (await freezeCurrentChanges(repository, { worktree })).candidateTree !== candidateTree) {
      return { kind: 'refused', reason: 'worktree_dirty_without_committed_only' };
    }
    const baseTree = await readCommitTree(objects, baseCommit);
    const changed = await listChangedEntries(reader, baseTree, candidateTree, '');
    const { identity, pathsDigest } = baseDiffIdentity({
      baseTree,
      candidateTree,
      paths: changed.map(({ path }) => path),
    });
    return {
      kind: 'resolved',
      candidate: {
        kind: 'base-diff',
        baseRef,
        baseTree,
        candidateTree,
        identity,
        pathsDigest,
      },
    };
  };

  const consumption = createTerminalConsumptionStore({
    fs,
    reviewTransactionsDir: join(layout.commonDir, DEFAULT_NAMESPACE, 'review-transactions'),
    repositoryRoot: layout.worktree,
  });

  return {
    candidates: {
      resolve: async ({ baseRef, committedOnly, projection }: CandidateRequest): Promise<CandidateResolution> => {
        // A staged base-diff is just the committed range, so the projection only matters for current changes.
        if (baseRef !== undefined) {
          return resolveBaseDiff(baseRef, committedOnly);
        }
        const frozen = await freezeCurrentChanges(repository, {
          worktree,
          ...(projection === 'staged' ? { projection } : {}),
        });
        return {
          kind: 'resolved',
          candidate: {
            kind: 'current-changes',
            ...(frozen.projection === undefined ? {} : { projection: frozen.projection }),
            baseTree: frozen.baseTree,
            candidateTree: frozen.candidateTree,
            identity: frozen.identity,
            pathsDigest: frozen.pathsDigest,
          },
        };
      },
    },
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
