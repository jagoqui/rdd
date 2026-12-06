export const REGULAR_FILE_MODE = 0o100644;

export const MAX_MDX_LINE_BYTES = 1024 * 1024;

export const MARKDOWN_EXTENSION = '.md';
export const MDX_EXTENSION = '.mdx';
export const PASSIVE_IMAGE_EXTENSIONS: ReadonlySet<string> = new Set(['.png', '.jpg', '.jpeg', '.gif']);
export const PASSIVE_TEXT_EXTENSIONS: ReadonlySet<string> = new Set([MDX_EXTENSION, '.rst', '.adoc']);

export const PASSIVE_IMAGE_SIGNATURES: ReadonlyArray<Uint8Array> = [
  Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a),
  Uint8Array.of(0xff, 0xd8, 0xff),
  new TextEncoder().encode('GIF87a'),
  new TextEncoder().encode('GIF89a'),
];

export const BYTE_ORDER_MARK = Uint8Array.of(0xef, 0xbb, 0xbf);
export const INTERPRETER_DIRECTIVE = Uint8Array.of(0x23, 0x21);

export const DOTENV_FILE_NAME = '.env';
export const INTERNAL_ASSETS_PREFIX = 'internal/assets/';

export const OPERATIONAL_MARKDOWN_FILE_NAMES: ReadonlySet<string> = new Set([
  'agents.md',
  'claude.md',
  'gemini.md',
  'kimi.md',
  'skill.md',
  'copilot-instructions.md',
]);

export const OPERATIONAL_DIRECTORY_SEGMENTS: ReadonlySet<string> = new Set([
  '.agent',
  '.agents',
  '.claude',
  '.codex',
  '.cursor',
  '.opencode',
  'openspec',
  'runtime',
]);

export const INTERNAL_OPERATIONAL_SEGMENTS: ReadonlySet<string> = new Set(['runtime', 'assets', 'templates']);

export const OPERATIONAL_NAME_TOKENS: ReadonlySet<string> = new Set([
  'agent',
  'agents',
  'skill',
  'skills',
  'prompt',
  'prompts',
  'instruction',
  'instructions',
  'orchestrator',
  'orchestrators',
  'workflow',
  'workflows',
]);

export const CANDIDATE_EXCLUDED_FILE_NAMES: ReadonlySet<string> = new Set([
  ...OPERATIONAL_MARKDOWN_FILE_NAMES,
  'soul.md',
  'tools.md',
]);

export const CANDIDATE_EXCLUDED_NAME_TOKENS: ReadonlySet<string> = new Set([
  'agent',
  'agents',
  'command',
  'commands',
  'prompt',
  'prompts',
  'rule',
  'rules',
  'runtime',
  'runtimes',
  'skill',
  'skills',
  'workflow',
  'workflows',
]);

export const CANDIDATE_EXCLUDED_SEGMENTS: ReadonlySet<string> = new Set([
  '.github',
  '.claude',
  '.codex',
  '.cursor',
  '.gemini',
  '.kiro',
  '.kilo',
  '.opencode',
  '.windsurf',
  ...CANDIDATE_EXCLUDED_NAME_TOKENS,
]);
