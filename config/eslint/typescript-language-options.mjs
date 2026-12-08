import babelParser from '@babel/eslint-parser';

export const TYPESCRIPT_LANGUAGE_OPTIONS = {
  parser: babelParser,
  sourceType: 'module',
  ecmaVersion: 'latest',
  parserOptions: {
    requireConfigFile: false,
    babelOptions: {
      babelrc: false,
      configFile: false,
      parserOpts: { plugins: ['typescript'] },
    },
  },
};
