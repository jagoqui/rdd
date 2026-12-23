import type { ResidueEntry, ResidueRefusal } from '#review-reclaim/domain/judge-residue/judge-residue.model.ts';

const RECORD_FILE = 'review-state.json';
const ATOMIC_PREFIX = '.atomic-';

const holdsAuthority = ({ name }: ResidueEntry): boolean => name === RECORD_FILE || name.startsWith(ATOMIC_PREFIX);

// Only a directory that never held authority may be quarantined: any record or in-flight write means `abandon` or a
// maintainer owns it. Anything but regular files is refused too, because the move here is a byte copy.
export const judgeResidue = (entries: ReadonlyArray<ResidueEntry>): ResidueRefusal | undefined => {
  if (entries.some(holdsAuthority)) {
    return 'authority_present';
  }
  return entries.every(({ kind }) => kind === 'file') ? undefined : 'residue_unsupported';
};
