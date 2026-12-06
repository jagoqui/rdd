import type { AttributesReader } from '#snapshot/application/ports/attributes-reader.port.ts';
import type { ObjectDatabase } from '#snapshot/application/ports/object-database.port.ts';
import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';
import type { RepositoryLayoutReader } from '#snapshot/application/ports/repository-layout-reader.port.ts';
import type { RepositoryLayout } from '#snapshot/domain/repository-layout/repository-layout.model.ts';

export interface FreezePorts {
  readonly fs: RepositoryFs;
  readonly layoutReader: RepositoryLayoutReader;
  readonly openObjectDatabase: (commonDir: string, namespace: string) => ObjectDatabase;
  readonly openAttributesReader: (layout: RepositoryLayout) => AttributesReader;
}
