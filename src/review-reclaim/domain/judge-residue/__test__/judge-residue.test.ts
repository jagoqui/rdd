import { judgeResidue } from '#review-reclaim/domain/judge-residue/judge-residue.ts';

describe('judgeResidue', () => {
  it('accepts an empty directory and one holding only regular stray files', () => {
    expect(judgeResidue([])).toBeUndefined();
    expect(judgeResidue([{ name: 'notes.txt', kind: 'file' }])).toBeUndefined();
  });

  it.each(['review-state.json', '.atomic-123'])('refuses a directory holding %s as authority', (name) => {
    expect(judgeResidue([{ name, kind: 'file' }])).toBe('authority_present');
  });

  it.each(['directory', 'symlink', 'other'] as const)('refuses a %s entry because the move is a byte copy', (kind) => {
    expect(judgeResidue([{ name: 'x', kind }])).toBe('residue_unsupported');
  });
});
