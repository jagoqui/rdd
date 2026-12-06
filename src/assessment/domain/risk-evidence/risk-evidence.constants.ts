import type { RiskSignal } from '#assessment/domain/risk-reason/risk-reason.model.ts';

export const SEMANTIC_SOURCE_EXTENSIONS: ReadonlySet<string> = new Set([
  '.c',
  '.cc',
  '.cpp',
  '.cs',
  '.go',
  '.h',
  '.hpp',
  '.java',
  '.js',
  '.jsx',
  '.kt',
  '.kts',
  '.php',
  '.py',
  '.rb',
  '.rs',
  '.sh',
  '.bash',
  '.zsh',
  '.ts',
  '.tsx',
]);

export const SHELL_EXTENSIONS: ReadonlySet<string> = new Set(['.sh', '.bash', '.zsh']);
export const WORKFLOW_EXTENSIONS: ReadonlySet<string> = new Set(['.yml', '.yaml']);
export const WORKFLOW_DIRECTORY = '.github/workflows/';

export const CONFIGURATION_BASE_NAMES: ReadonlySet<string> = new Set([
  'go.mod',
  'go.sum',
  'package.json',
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  'dockerfile',
  'makefile',
]);
export const CONFIGURATION_EXTENSIONS: ReadonlySet<string> = new Set([
  '.json',
  '.yaml',
  '.yml',
  '.toml',
  '.ini',
  '.env',
]);
export const DOT_ENV_BASE_NAME = '.env';
export const DOT_ENV_VARIANT_PREFIX = '.env.';

export const EXCLUDED_RISK_SEGMENTS: ReadonlySet<string> = new Set([
  'docs',
  'testdata',
  'fixture',
  'fixtures',
  '__fixtures__',
]);

export const TEST_DIRECTORY_SEGMENTS: ReadonlySet<string> = new Set(['__tests__', 'testdata']);
export const TEST_NAME_SUFFIXES: ReadonlyArray<string> = ['_test.go', '_test.py'];
export const TEST_NAME_INFIXES: ReadonlyArray<string> = ['.test.', '.spec.'];
export const TEST_PYTHON_PREFIX = 'test_';
export const TEST_PYTHON_EXTENSION = '.py';

export const HOT_PATH_TOKEN_SIGNALS: ReadonlyMap<string, RiskSignal> = new Map<string, RiskSignal>([
  ['auth', 'auth'],
  ['security', 'security'],
  ['webhook', 'security'],
  ['payments', 'payments'],
]);

export const EXECUTE_BITS = 0o111;
export const README_BASE_PREFIX = 'readme';

export const TEXT_EXTENSION = '.txt';
