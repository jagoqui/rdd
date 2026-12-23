export type ResidueKind = 'file' | 'directory' | 'symlink' | 'other';

export interface ResidueEntry {
  readonly name: string;
  readonly kind: ResidueKind;
}

export type ResidueRefusal = 'authority_present' | 'residue_unsupported';
