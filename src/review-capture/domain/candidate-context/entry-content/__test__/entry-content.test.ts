import { bytesOf, createTreeEntry } from '#review-capture/domain/candidate-context/candidate-context.mock.ts';
import { entryContent } from '#review-capture/domain/candidate-context/entry-content/entry-content.ts';

describe('entryContent', () => {
  it('returns the blob bytes', () => {
    const entry = createTreeEntry({ id: 'x1' });
    const bytes = bytesOf('data');

    expect(entryContent(entry, new Map([['x1', bytes]]))).toBe(bytes);
  });

  it('renders a gitlink as the subproject line git shows', () => {
    const entry = createTreeEntry({ kind: 'commit', mode: '160000', id: 'f'.repeat(40) });

    expect(entryContent(entry, new Map())).toEqual(bytesOf(`Subproject commit ${'f'.repeat(40)}\n`));
  });

  it('throws when the blob was not loaded, instead of treating it as empty', () => {
    expect(() => entryContent(createTreeEntry({ id: 'missing' }), new Map())).toThrow('missing blob missing');
  });
});
