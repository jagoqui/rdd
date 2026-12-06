import type { Attributes } from '#snapshot/domain/git-attributes/git-attributes.model.ts';
import type { UnsupportedFeature } from '#snapshot/domain/refusal/unsupported-feature.model.ts';

export const unsupportedAttributeFeatures = (attributes: Attributes): Array<UnsupportedFeature> => {
  const filter = attributes.get('filter');
  const features: Array<UnsupportedFeature> = [];
  if (typeof filter === 'string' || filter === true) {
    features.push('filter');
  }
  if (attributes.get('ident') === true) {
    features.push('ident');
  }
  if (typeof attributes.get('working-tree-encoding') === 'string') {
    features.push('working-tree-encoding');
  }
  return features;
};
