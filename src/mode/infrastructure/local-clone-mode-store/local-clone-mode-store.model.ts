import type { ExclusiveFileWriter } from '#shared/application/ports/exclusive-file-writer.port.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

export interface LocalCloneModeStoreOptions {
  readonly fs: RepositoryFs;
  readonly writer: ExclusiveFileWriter;
}
