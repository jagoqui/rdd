import { compareBytes } from '#snapshot/domain/bytes/compare-bytes/compare-bytes.ts';
import { RepositoryFeatureUnsupportedError } from '#snapshot/domain/refusal/repository-feature-unsupported-error/repository-feature-unsupported.error.ts';
import type { RefusalCollector, UnsupportedFeature } from '#snapshot/domain/refusal/unsupported-feature.model.ts';

export const createRefusalCollector = (): RefusalCollector => {
  const refusals = new Map<UnsupportedFeature, Array<string>>();
  return {
    refuse: (feature, path) => {
      const paths = refusals.get(feature) ?? [];
      paths.push(path);
      refusals.set(feature, paths);
    },
    throwFirst: () => {
      const [first] = refusals;
      if (first !== undefined) {
        throw new RepositoryFeatureUnsupportedError(first[0], { paths: first[1].sort(compareBytes) });
      }
    },
  };
};
