import { realpath } from 'node:fs/promises';
import { join } from 'node:path';

import type { AssessPorts } from '#assessment/application/assess-candidate/assess-candidate.model.ts';
import type { CandidateRequest, CandidateResolution } from '#assessment/application/ports/candidate-source.port.ts';
import { listChangedEntries } from '#assessment/application/read-candidate-changes/list-changed-entries/list-changed-entries.ts';
import { createTerminalConsumptionStore } from '#assessment/infrastructure/terminal-consumption-store/terminal-consumption-store.adapter.ts';
import { createTreeObjectReader } from '#assessment/infrastructure/tree-object-reader/tree-object-reader.adapter.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { DEFAULT_NAMESPACE } from '#snapshot/application/freeze-current-changes/freeze-current-changes.constants.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import { readCommitTree } from '#snapshot/application/read-commit-tree/read-commit-tree.ts';
import { resolveHeadCommit } from '#snapshot/application/resolve-head-commit/resolve-head-commit.ts';
import { BASE_DIFF_KIND } from '#snapshot/domain/identity/identity.constants.ts';
import { pathsDigest } from '#snapshot/domain/identity/paths-digest/paths-digest.ts';
import { snapshotIdentity } from '#snapshot/domain/identity/snapshot-identity/snapshot-identity.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

const FULL_OBJECT_ID = /^[0-9a-f]{40}$/u;
const REF_PREFIXES = ['', 'refs/heads/', 'refs/tags/', 'refs/remotes/'];

export const canonicalWorktreePath = (worktree: string): Promise<string> => realpath(worktree).catch(() => worktree);

// Composition root for `assess`: it is the only place that joins the assessment and snapshot capabilities.
export const createAssessmentPorts = async (fs: RepositoryFs, requestedWorktree: string): Promise<AssessPorts> => {
  const worktree = await canonicalWorktreePath(requestedWorktree);
  const repository = createRepositoryPorts({ fs });
  const layout = await repository.layoutReader.discover(worktree, []);
  const objects = repository.openObjectDatabase(layout.commonDir, DEFAULT_NAMESPACE);

  const reader = createTreeObjectReader(objects);

  const resolveBaseCommit = async (baseRef: string): Promise<string | undefined> => {
    if (FULL_OBJECT_ID.test(baseRef)) {
      return baseRef;
    }
    for (const prefix of REF_PREFIXES) {
      const found = await objects.resolveRef(layout.commonDir, `${prefix}${baseRef}`);
      if (found !== undefined) {
        return found;
      }
    }
    return undefined;
  };

  const resolveBaseDiff = async (baseRef: string, committedOnly: boolean): Promise<CandidateResolution> => {
    const baseCommit = await resolveBaseCommit(baseRef);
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
    const changedPathsDigest = pathsDigest(changed.map(({ path }) => path));
    const identity = snapshotIdentity({
      kind: BASE_DIFF_KIND,
      baseTree,
      candidateTree,
      pathsDigest: changedPathsDigest,
    });
    return {
      kind: 'resolved',
      candidate: {
        kind: 'base-diff',
        baseRef,
        baseTree,
        candidateTree,
        identity,
        pathsDigest: changedPathsDigest,
      },
    };
  };

  return {
    candidates: {
      resolve: async ({ baseRef, committedOnly }: CandidateRequest): Promise<CandidateResolution> => {
        if (baseRef !== undefined) {
          return resolveBaseDiff(baseRef, committedOnly);
        }
        const frozen = await freezeCurrentChanges(repository, { worktree });
        return {
          kind: 'resolved',
          candidate: {
            kind: 'current-changes',
            baseTree: frozen.baseTree,
            candidateTree: frozen.candidateTree,
            identity: frozen.identity,
            pathsDigest: frozen.pathsDigest,
          },
        };
      },
    },
    consumption: createTerminalConsumptionStore({
      fs,
      reviewTransactionsDir: join(layout.commonDir, DEFAULT_NAMESPACE, 'review-transactions'),
      repositoryRoot: layout.worktree,
    }),
    objects: reader,
  };
};
