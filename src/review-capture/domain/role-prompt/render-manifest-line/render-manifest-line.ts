import type { ManifestEntry } from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import { MANIFEST_MARKER } from '#review-capture/domain/role-prompt/role-prompt.constants.ts';
import { toManifestWire } from '#review-capture/domain/role-prompt/to-manifest-wire/to-manifest-wire.ts';

export const renderManifestLine = (manifest: ReadonlyArray<ManifestEntry>): string =>
  `${MANIFEST_MARKER} ${JSON.stringify(manifest.map((entry) => toManifestWire(entry)))}`;
