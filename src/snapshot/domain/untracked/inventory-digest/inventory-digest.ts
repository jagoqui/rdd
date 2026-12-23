import { taggedDigest } from '#snapshot/domain/identity/tagged-digest/tagged-digest.ts';
import { INTENDED_UNTRACKED_INVENTORY_DOMAIN } from '#snapshot/domain/untracked/untracked.constants.ts';

// `sortedPaths` is the canonical, bytewise sorted inventory. An empty inventory still hashes the domain tag.
export const inventoryDigest = (sortedPaths: ReadonlyArray<string>): string =>
  taggedDigest(INTENDED_UNTRACKED_INVENTORY_DOMAIN, sortedPaths);
