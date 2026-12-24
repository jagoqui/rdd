import type {
  CandidateRequest,
  CandidateResolution,
  CandidateSource,
} from '#assessment/application/ports/candidate-source.port.ts';
import type { TreeObjectReader } from '#assessment/application/ports/tree-object-reader.port.ts';
import { listChangedEntries } from '#assessment/application/read-candidate-changes/list-changed-entries/list-changed-entries.ts';
import { baseDiffIdentity, overlayIdentity } from '#compose-boundary-history.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import type { FreezePorts } from '#snapshot/application/ports/freeze-ports.port.ts';
import type { ObjectDatabase } from '#snapshot/application/ports/object-database.port.ts';
import { readCommitTree } from '#snapshot/application/read-commit-tree/read-commit-tree.ts';
import { resolveHeadCommit } from '#snapshot/application/resolve-head-commit/resolve-head-commit.ts';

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

interface CandidateSourceOptions {
  readonly repository: FreezePorts;
  readonly objects: ObjectDatabase;
  readonly reader: TreeObjectReader;
  readonly fs: RepositoryFs;
  readonly worktree: string;
  readonly gitDir: string;
  readonly commonDir: string;
}

const resolveBaseDiff = async (
  { repository, objects, reader, fs, worktree, gitDir, commonDir }: CandidateSourceOptions,
  baseRef: string,
  committedOnly: boolean,
): Promise<CandidateResolution> => {
  const baseCommit = await resolveBaseCommit(objects, commonDir, baseRef);
  const headCommit = await resolveHeadCommit(fs, objects, gitDir, commonDir);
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

// The overlay reviews the base ref against the live worktree, so unlike a plain base ref it never needs a clean tree.
const resolveOverlay = async (
  { repository, objects, reader, worktree, commonDir }: CandidateSourceOptions,
  baseRef: string,
): Promise<CandidateResolution> => {
  const baseCommit = await resolveBaseCommit(objects, commonDir, baseRef);
  if (baseCommit === undefined) {
    return { kind: 'refused', reason: 'base_ref_unresolvable' };
  }
  const baseTree = await readCommitTree(objects, baseCommit);
  const { candidateTree } = await freezeCurrentChanges(repository, { worktree });
  const changed = await listChangedEntries(reader, baseTree, candidateTree, '');
  const { identity, pathsDigest } = overlayIdentity({
    baseTree,
    candidateTree,
    paths: changed.map(({ path }) => path),
  });
  return {
    kind: 'resolved',
    candidate: { kind: 'base-workspace-overlay', baseRef, baseTree, candidateTree, identity, pathsDigest },
  };
};

// Joins the three ways a candidate is named: the live changes, a committed range and a base ref plus the live worktree.
export const createCandidateSource = (options: CandidateSourceOptions): CandidateSource => {
  const { repository, worktree } = options;
  return {
    resolve: async ({
      baseRef,
      committedOnly,
      projection,
      workspaceOverlay,
    }: CandidateRequest): Promise<CandidateResolution> => {
      if (baseRef !== undefined && workspaceOverlay === true) {
        return resolveOverlay(options, baseRef);
      }
      // A staged base-diff is just the committed range, so the projection only matters for current changes.
      if (baseRef !== undefined) {
        return resolveBaseDiff(options, baseRef, committedOnly);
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
  };
};
