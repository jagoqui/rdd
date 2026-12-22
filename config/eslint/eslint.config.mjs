import { defineConfig, globalIgnores } from 'eslint/config';
import checkFile from 'eslint-plugin-check-file';

import hexagonal from '../tools/eslint-plugin-hexagonal/eslint-plugin-hexagonal.mjs';
import { TYPESCRIPT_LANGUAGE_OPTIONS } from './typescript-language-options.mjs';

const LINTED_ROOTS = ['src', 'e2e', 'scripts', 'config'];
const TYPE_ASSERTION_SELECTORS = [
  {
    selector: "TSAsExpression:not([typeAnnotation.type='TSTypeReference'][typeAnnotation.typeName.name='const'])",
    message: "Avoid 'as' assertions (only 'as const' is allowed). Narrow the type or use 'satisfies'.",
  },
  {
    selector: 'TSTypeAssertion',
    message: 'Avoid angle-bracket assertions. Narrow the type or use satisfies.',
  },
];
const SWITCH_SELECTOR = {
  selector: 'SwitchStatement',
  message: 'Avoid switch statements. Use a literal object lookup table or a strategy map (ENG-CODE-006).',
};
const EXPORTED_TYPE_SELECTORS = [
  {
    selector: 'ExportNamedDeclaration > TSInterfaceDeclaration',
    message: 'Exported interfaces live in *.model.ts or *.port.ts files.',
  },
  {
    selector: 'ExportNamedDeclaration > TSTypeAliasDeclaration',
    message: 'Exported type aliases live in *.model.ts or *.port.ts files.',
  },
];
const CROSS_FOLDER_RELATIVE_IMPORT = {
  regex: String.raw`^\.\./[^/]+/`,
  message: 'Cross-folder relative import. Use a Node subpath import (#<capability>/<layer>/...).',
};

const VITEST_IMPORT = {
  name: 'vitest',
  message: 'Vitest globals are enabled; use them instead of importing vitest.',
};

const byRoot = (convention, folderPattern) =>
  Object.fromEntries(LINTED_ROOTS.map((root) => [`${root}/${folderPattern}`, convention]));

export default defineConfig([
  globalIgnores([
    'dist/**',
    'coverage/**',
    'reports/**',
    '.stryker-tmp/**',
    'assets/**',
    '.agents/**',
    '.claude/**',
    '.codegraph/**',
    '.github/**',
    '.sinergia/**',
  ]),
  {
    files: ['**/*.ts'],
    languageOptions: TYPESCRIPT_LANGUAGE_OPTIONS,
  },
  {
    files: ['**/*.{ts,mjs}'],
    rules: {
      'func-style': ['error', 'expression'],
      'prefer-arrow-callback': 'error',
      'max-lines-per-function': ['error', { max: 80 }],
      'max-depth': ['error', 3],
      'max-nested-callbacks': ['error', 3],
      'no-plusplus': 'error',
      'no-restricted-syntax': ['error', ...TYPE_ASSERTION_SELECTORS, SWITCH_SELECTOR],
    },
  },
  {
    files: ['src/**/*.ts'],
    ignores: ['**/*.model.ts', '**/*.port.ts'],
    rules: {
      'no-restricted-syntax': ['error', ...TYPE_ASSERTION_SELECTORS, SWITCH_SELECTOR, ...EXPORTED_TYPE_SELECTORS],
    },
  },
  {
    files: LINTED_ROOTS.map((root) => `${root}/**/*.{ts,mjs}`),
    plugins: { 'check-file': checkFile },
    rules: {
      'check-file/no-index': ['error', { ignoreMiddleExtensions: true }],
      'check-file/folder-match-with-fex': ['error', { '*.test.{ts,mjs}': '**/__test__/' }],
      'check-file/filename-naming-convention': [
        'error',
        byRoot('KEBAB_CASE', '**/*.{ts,mjs}'),
        { ignoreMiddleExtensions: true },
      ],
      'check-file/folder-naming-convention': ['error', byRoot('KEBAB_CASE', '**/!(__test__)/')],
    },
  },
  {
    files: ['src/**/*.ts'],
    plugins: { hexagonal },
    rules: {
      'hexagonal/layer-boundaries': ['error', { domainExternals: ['node:crypto'] }],
      'no-restricted-imports': ['error', { patterns: [CROSS_FOLDER_RELATIVE_IMPORT] }],
    },
  },
  {
    files: ['**/__test__/**/*.test.{ts,mjs}'],
    rules: {
      'no-restricted-imports': ['error', { paths: [VITEST_IMPORT] }],
    },
  },
  {
    files: ['src/**/__test__/**/*.test.ts'],
    rules: {
      'no-restricted-imports': ['error', { paths: [VITEST_IMPORT], patterns: [CROSS_FOLDER_RELATIVE_IMPORT] }],
    },
  },
  {
    files: ['e2e/**/*.test.ts'],
    rules: {
      'check-file/folder-match-with-fex': 'off',
      'no-restricted-imports': ['error', { paths: [VITEST_IMPORT] }],
    },
  },
]);
