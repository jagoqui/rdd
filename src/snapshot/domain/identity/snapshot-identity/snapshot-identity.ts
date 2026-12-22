import {
  BASE_WORKSPACE_OVERLAY_KIND,
  OVERLAY_SNAPSHOT_DOMAIN,
  SNAPSHOT_DOMAIN,
  STAGED_SNAPSHOT_DOMAIN,
} from '#snapshot/domain/identity/identity.constants.ts';
import type { SnapshotComponents } from '#snapshot/domain/identity/snapshot-components.model.ts';
import { taggedDigest } from '#snapshot/domain/identity/tagged-digest/tagged-digest.ts';

export const snapshotIdentity = (components: SnapshotComponents): string => {
  const { kind, baseTree, candidateTree, pathsDigest } = components;
  if (kind === BASE_WORKSPACE_OVERLAY_KIND) {
    return taggedDigest(OVERLAY_SNAPSHOT_DOMAIN, [kind, baseTree, candidateTree, pathsDigest]);
  }
  return components.projection === 'staged'
    ? taggedDigest(STAGED_SNAPSHOT_DOMAIN, [kind, components.projection, baseTree, candidateTree, pathsDigest])
    : taggedDigest(SNAPSHOT_DOMAIN, [kind, baseTree, candidateTree, pathsDigest]);
};
