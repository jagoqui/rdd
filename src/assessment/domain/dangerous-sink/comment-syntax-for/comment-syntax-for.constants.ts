import type { CommentSyntax } from '#assessment/domain/dangerous-sink/dangerous-sink.model.ts';

export const HASH_COMMENT_FILE_NAMES: ReadonlyArray<string> = ['dockerfile', 'makefile', 'cmakelists.txt', '.env'];

export const ENV_FILE_PREFIX = '.env.';

export const REQUIREMENTS_PREFIX = 'requirements';

export const REQUIREMENTS_SUFFIX = '.txt';

export const COMMENT_SYNTAX_BY_EXTENSION: ReadonlyMap<string, CommentSyntax> = new Map<string, CommentSyntax>([
  ...[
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
  ].map((extension): [string, CommentSyntax] => [extension, 'hash']),
  ...['.sql', '.lua', '.hs', '.adb', '.ads'].map((extension): [string, CommentSyntax] => [extension, 'dash']),
  ...[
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
  ].map((extension): [string, CommentSyntax] => [extension, 'slash']),
]);
