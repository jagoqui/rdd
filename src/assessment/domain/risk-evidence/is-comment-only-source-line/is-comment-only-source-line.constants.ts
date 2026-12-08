export const HASH_COMMENT_BASE_NAMES: ReadonlySet<string> = new Set([
  'dockerfile',
  'makefile',
  'cmakelists.txt',
  '.env',
]);
export const HASH_COMMENT_BASE_PREFIXES: ReadonlyArray<string> = ['.env.'];
export const REQUIREMENTS_PREFIX = 'requirements';
export const REQUIREMENTS_SUFFIX = '.txt';

export const HASH_COMMENT_EXTENSIONS: ReadonlySet<string> = new Set([
  '.sh',
  '.bash',
  '.zsh',
  '.py',
  '.rb',
  '.pl',
  '.pm',
  '.r',
  '.ps1',
  '.psm1',
  '.yaml',
  '.yml',
  '.toml',
  '.ini',
  '.conf',
  '.cfg',
  '.cmake',
  '.mk',
  '.tf',
  '.nix',
]);
export const DASH_COMMENT_EXTENSIONS: ReadonlySet<string> = new Set(['.sql', '.lua', '.hs', '.adb', '.ads']);
export const SLASH_COMMENT_EXTENSIONS: ReadonlySet<string> = new Set([
  '.c',
  '.cc',
  '.cpp',
  '.h',
  '.hpp',
  '.cs',
  '.go',
  '.java',
  '.js',
  '.jsx',
  '.kt',
  '.kts',
  '.php',
  '.rs',
  '.swift',
  '.ts',
  '.tsx',
  '.scala',
  '.dart',
]);

export const HASH_MARKER = '#';
export const DASH_MARKER = '--';
export const LINE_MARKER = '//';
export const BLOCK_OPEN = '/*';
export const BLOCK_CLOSE = '*/';
export const BLOCK_CONTINUATION = '*';
