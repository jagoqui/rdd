export type UnsupportedFeature =
  | 'split-index'
  | 'sparse-index'
  | 'index-extension'
  | 'index-version'
  | 'skip-worktree'
  | 'filter'
  | 'ident'
  | 'working-tree-encoding'
  | 'object-format'
  | 'non-utf8-path'
  | 'unmerged-index';

export interface RefusalDetails {
  readonly paths?: ReadonlyArray<string>;
  readonly detail?: string;
}

export interface RefusalCollector {
  readonly refuse: (feature: UnsupportedFeature, path: string) => void;
  readonly throwFirst: () => void;
}
