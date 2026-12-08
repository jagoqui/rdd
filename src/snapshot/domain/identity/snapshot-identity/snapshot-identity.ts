import { SNAPSHOT_DOMAIN } from '#snapshot/domain/identity/identity.constants.ts';
import type { SnapshotComponents } from '#snapshot/domain/identity/snapshot-components.model.ts';
import { taggedDigest } from '#snapshot/domain/identity/tagged-digest/tagged-digest.ts';

export const snapshotIdentity = (components: SnapshotComponents): string =>
  taggedDigest(SNAPSHOT_DOMAIN, [
    components.kind,
    components.baseTree,
    components.candidateTree,
    components.pathsDigest,
  ]);
