import { PATHS_DOMAIN } from '#snapshot/domain/identity/identity.constants.ts';
import { taggedDigest } from '#snapshot/domain/identity/tagged-digest/tagged-digest.ts';

export const pathsDigest = (sortedPaths: ReadonlyArray<string>): string => taggedDigest(PATHS_DOMAIN, sortedPaths);
