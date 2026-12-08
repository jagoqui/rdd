import { createTreeEntry } from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { entryClass } from '#review-capture/domain/candidate-context/entry-class/entry-class.ts';

describe('entryClass', () => {
  it('classes a commit entry as a gitlink', () => {
    expect(entryClass(createTreeEntry({ kind: 'commit', mode: '160000' }))).toBe('gitlink');
  });

  it('classes mode 120000 as a symlink', () => {
    expect(entryClass(createTreeEntry({ mode: '120000' }))).toBe('symlink');
  });

  it('classes the other blobs as regular files, executable or not', () => {
    expect(entryClass(createTreeEntry({ mode: '100644' }))).toBe('regular');
    expect(entryClass(createTreeEntry({ mode: '100755' }))).toBe('regular');
  });
});
