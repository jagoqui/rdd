import layerBoundaries from './rules/layer-boundaries.mjs';

export default {
  meta: { name: 'eslint-plugin-hexagonal', version: '1.0.0' },
  rules: {
    'layer-boundaries': layerBoundaries,
  },
};
