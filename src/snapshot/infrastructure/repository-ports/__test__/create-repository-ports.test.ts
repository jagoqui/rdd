import { createGitattributesReader } from '#snapshot/infrastructure/gitattributes-reader/gitattributes-reader.adapter.ts';
import { createObjectDatabase } from '#snapshot/infrastructure/object-database/object-database.adapter.ts';
import { createFsRepositoryLayoutReader } from '#snapshot/infrastructure/repository-layout-reader/fs-repository-layout-reader.adapter.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';
import { createGitConfig } from '#testing/mocks/git-config.mock.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

vi.mock('#snapshot/infrastructure/gitattributes-reader/gitattributes-reader.adapter.ts');
vi.mock('#snapshot/infrastructure/object-database/object-database.adapter.ts');
vi.mock('#snapshot/infrastructure/repository-layout-reader/fs-repository-layout-reader.adapter.ts');

const layout = { worktree: '/w', gitDir: '/w/.git', commonDir: '/c', config: createGitConfig() };

describe('createRepositoryPorts', () => {
  it('reads through fs and writes the private store through stateFs', () => {
    const fs = createRepositoryFsMock();
    const stateFs = createRepositoryFsMock();

    const ports = createRepositoryPorts({ fs, stateFs });
    ports.openObjectDatabase('/c', 'ns');
    ports.openAttributesReader(layout);

    expect(ports.fs).toBe(fs);
    expect(createFsRepositoryLayoutReader).toHaveBeenCalledWith(fs);
    expect(createObjectDatabase).toHaveBeenCalledWith(fs, stateFs, '/c', 'ns');
    expect(createGitattributesReader).toHaveBeenCalledWith(fs, '/w', '/c');
  });

  it('uses the read side for the private store when no state FS is given', () => {
    const fs = createRepositoryFsMock();

    createRepositoryPorts({ fs }).openObjectDatabase('/c', 'ns');

    expect(createObjectDatabase).toHaveBeenCalledWith(fs, fs, '/c', 'ns');
  });
});
