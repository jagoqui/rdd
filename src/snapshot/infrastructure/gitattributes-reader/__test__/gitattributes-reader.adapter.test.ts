import { join } from 'node:path';

import { attributeBases } from '#snapshot/domain/git-attributes/attribute-bases/attribute-bases.ts';
import { parseAttributes } from '#snapshot/domain/git-attributes/parse-attributes/parse-attributes.ts';
import { resolveAttributes } from '#snapshot/domain/git-attributes/resolve-attributes/resolve-attributes.ts';
import { createGitattributesReader } from '#snapshot/infrastructure/gitattributes-reader/gitattributes-reader.adapter.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#snapshot/domain/git-attributes/attribute-bases/attribute-bases.ts');
vi.mock('#snapshot/domain/git-attributes/parse-attributes/parse-attributes.ts');
vi.mock('#snapshot/domain/git-attributes/resolve-attributes/resolve-attributes.ts');

const rootRule = { matcher: /root/, basenameOnly: true, assignments: [] };
const infoRule = { matcher: /info/, basenameOnly: true, assignments: [] };

describe('createGitattributesReader', () => {
  it('reads .gitattributes from the root down, then info/attributes, and resolves them in that order', async () => {
    vi.mocked(attributeBases).mockReturnValue(['', 'a']);
    vi.mocked(parseAttributes).mockImplementation((text) => (text === 'root' ? [rootRule] : [infoRule]));
    const resolved = new Map([['text', true]]);
    vi.mocked(resolveAttributes).mockReturnValue(resolved);
    const fs = createRepositoryFsMock({
      files: { [join('/w', '.gitattributes')]: 'root', [join('/c', 'info', 'attributes')]: 'info' },
    });

    await expect(createGitattributesReader(fs, '/w', '/c').attributesFor('a/b.txt')).resolves.toBe(resolved);
    expect(resolveAttributes).toHaveBeenCalledWith('a/b.txt', [
      { base: '', rules: [rootRule] },
      { base: 'a', rules: [] },
      { base: '', rules: [infoRule] },
    ]);
    expect(fs.readFileIfExists.mock.calls.map(([path]) => path)).toEqual([
      join('/w', '.gitattributes'),
      join('/w', 'a', '.gitattributes'),
      join('/c', 'info', 'attributes'),
    ]);
  });

  it('reads each attributes file once', async () => {
    vi.mocked(attributeBases).mockReturnValue(['']);
    vi.mocked(parseAttributes).mockReturnValue([]);
    const fs = createRepositoryFsMock({ files: { [join('/w', '.gitattributes')]: '' } });
    const reader = createGitattributesReader(fs, '/w', '/c');

    await reader.attributesFor('x');
    await reader.attributesFor('y');

    expect(fs.readFileIfExists).toHaveBeenCalledTimes(2);
  });
});
