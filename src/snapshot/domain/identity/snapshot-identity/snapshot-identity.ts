import { SNAPSHOT_DOMAIN, STAGED_SNAPSHOT_DOMAIN } from '#snapshot/domain/identity/identity.constants.ts';
import type { SnapshotComponents } from '#snapshot/domain/identity/snapshot-components.model.ts';
import { taggedDigest } from '#snapshot/domain/identity/tagged-digest/tagged-digest.ts';

export const snapshotIdentity = (components: SnapshotComponents): string =>
  components.projection === 'staged'
    ? taggedDigest(STAGED_SNAPSHOT_DOMAIN, [
        components.kind,
        components.projection,
        components.baseTree,
        components.candidateTree,
        components.pathsDigest,
      ])
    : taggedDigest(SNAPSHOT_DOMAIN, [
        components.kind,
        components.baseTree,
        components.candidateTree,
        components.pathsDigest,
      ]);
