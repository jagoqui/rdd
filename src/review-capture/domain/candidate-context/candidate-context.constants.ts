export const MANIFEST_STATUSES = ['added', 'modified', 'deleted', 'renamed'] as const;

export const TREE_ENTRY_KINDS = ['blob', 'tree', 'commit'] as const;

export const DEPENDENCY_LOCK_FILE_NAMES: ReadonlyArray<string> = [
  'package-lock.json',
  'npm-shrinkwrap.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  'go.sum',
  'Cargo.lock',
  'Gemfile.lock',
  'poetry.lock',
  'composer.lock',
];

export const GENERATED_DIRECTORY_NAMES: ReadonlyArray<string> = ['dist', 'vendor', 'node_modules'];

export const GENERATED_FILE_SUFFIXES: ReadonlyArray<string> = ['.min.js', '.min.css', '.js.map', '.css.map', '.pb.go'];

export const GOLDEN_DIRECTORY_SEGMENT = '/testdata/golden/';

export const GOLDEN_FILE_SUFFIX = '.golden';

export const SYMLINK_MODE = '120000';

export const SUBPROJECT_PREFIX = 'Subproject commit ';

export const MAX_SIMILARITY_SCORE = 60000;

export const MINIMUM_RENAME_SCORE = 30000;

export const RENAME_LIMIT = 1000;

export const SIMILARITY_CHUNK_BYTES = 64;

export const NEWLINE_BYTE = 10;

export const CARRIAGE_RETURN_BYTE = 13;

export const HASH_DOMAINS = {
  manifest: 'rdd.review-candidate-manifest/v1',
  diff: 'rdd.review-candidate-diff/v1',
  subject: 'rdd.review-candidate-subject/v1',
} as const;

export const SUBJECT_SCHEMA = 'rdd.review-candidate-subject/v1';

export const SCHEMA_KEY = 'schema';

export const TARGET_IDENTITY_KEY = 'target_identity';

export const BASE_TREE_KEY = 'base_tree';

export const CANDIDATE_TREE_KEY = 'candidate_tree';

export const MANIFEST_DIGEST_KEY = 'changed_path_manifest_sha256';

export const DIFF_DIGEST_KEY = 'candidate_diff_sha256';

export const OLD_PATH_KEY = 'old_path';

export const EVIDENCE_HEADINGS = {
  manifest: '## Changed-path manifest (one JSON object per line)',
  nameStatus: '## Name-status',
  numstat: '## Numstat',
  omitted: '## Paths whose content is omitted (generated)',
  patch: '## Patch (zero context)',
} as const;
