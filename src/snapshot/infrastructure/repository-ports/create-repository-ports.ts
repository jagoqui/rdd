import type { FreezePorts } from '#snapshot/application/ports/freeze-ports.port.ts';
import { createGitattributesReader } from '#snapshot/infrastructure/gitattributes-reader/gitattributes-reader.adapter.ts';
import { createObjectDatabase } from '#snapshot/infrastructure/object-database/object-database.adapter.ts';
import { createFsRepositoryLayoutReader } from '#snapshot/infrastructure/repository-layout-reader/fs-repository-layout-reader.adapter.ts';
import type { RepositoryPortsOptions } from '#snapshot/infrastructure/repository-ports/repository-ports.model.ts';

export const createRepositoryPorts = ({ fs, stateFs = fs }: RepositoryPortsOptions): FreezePorts => ({
  fs,
  layoutReader: createFsRepositoryLayoutReader(fs),
  openObjectDatabase: (commonDir, namespace) => createObjectDatabase(fs, stateFs, commonDir, namespace),
  openAttributesReader: (layout) => createGitattributesReader(fs, layout.worktree, layout.commonDir),
});
