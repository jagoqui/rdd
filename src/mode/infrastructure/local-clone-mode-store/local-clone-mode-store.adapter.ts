import { join } from 'node:path';

import type { CloneModeStore } from '#mode/application/ports/clone-mode-store.port.ts';
import { encodeOverrideRecord } from '#mode/domain/clone-override/encode-override-record/encode-override-record.ts';
import { generationFileName } from '#mode/domain/clone-override/generation-file-name/generation-file-name.ts';
import type { LocalCloneModeStoreOptions } from '#mode/infrastructure/local-clone-mode-store/local-clone-mode-store.model.ts';
import { locateModeDirectory } from '#mode/infrastructure/locate-mode-directory/locate-mode-directory.ts';
import { readCloneHead } from '#mode/infrastructure/read-clone-head/read-clone-head.ts';
import { RepositoryLayoutError } from '#shared/domain/git-directory/repository-layout-error/repository-layout.error.ts';

export const createLocalCloneModeStore = ({ fs, writer }: LocalCloneModeStoreOptions): CloneModeStore => ({
  readHead: async (worktree) => {
    const directory = await locateModeDirectory(fs, worktree);
    return directory === undefined ? { kind: 'no-repository' } : readCloneHead(fs, directory);
  },
  publish: async (worktree, record) => {
    const directory = await locateModeDirectory(fs, worktree);
    if (directory === undefined) {
      throw new RepositoryLayoutError(`${worktree} is not the root of a git worktree`);
    }
    return writer.writeFileExclusive(
      join(directory, generationFileName(record.generation)),
      encodeOverrideRecord(record),
    );
  },
});
