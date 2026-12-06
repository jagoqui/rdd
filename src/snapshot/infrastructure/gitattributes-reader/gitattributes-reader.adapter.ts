import { join } from 'node:path';

import type { AttributesReader } from '#snapshot/application/ports/attributes-reader.port.ts';
import type { RepositoryFs } from '#snapshot/application/ports/repository-fs.port.ts';
import { attributeBases } from '#snapshot/domain/git-attributes/attribute-bases/attribute-bases.ts';
import type { AttributeRule, AttributeSource } from '#snapshot/domain/git-attributes/git-attributes.model.ts';
import { parseAttributes } from '#snapshot/domain/git-attributes/parse-attributes/parse-attributes.ts';
import { resolveAttributes } from '#snapshot/domain/git-attributes/resolve-attributes/resolve-attributes.ts';

const decoder = new TextDecoder();

// Check-in direction (worktree -> index). Precedence: root `.gitattributes`, deeper ones, then
// `<common-dir>/info/attributes`. Not read (F0 gap): `core.attributesFile` and `[attr]` macros.
export const createGitattributesReader = (fs: RepositoryFs, worktree: string, commonDir: string): AttributesReader => {
  const cache = new Map<string, Promise<Array<AttributeRule>>>();
  const infoAttributes = join(commonDir, 'info', 'attributes');
  const rulesIn = (file: string): Promise<Array<AttributeRule>> => {
    const cached = cache.get(file);
    if (cached !== undefined) {
      return cached;
    }
    const pending = fs
      .readFileIfExists(file)
      .then((bytes) => (bytes === undefined ? [] : parseAttributes(decoder.decode(bytes))));
    cache.set(file, pending);
    return pending;
  };
  return {
    attributesFor: async (logicalPath) => {
      const files = attributeBases(logicalPath).map((base) => ({
        base,
        file: join(worktree, ...base.split('/'), '.gitattributes'),
      }));
      const sources: Array<AttributeSource> = [];
      for (const { base, file } of [...files, { base: '', file: infoAttributes }]) {
        sources.push({ base, rules: await rulesIn(file) });
      }
      return resolveAttributes(logicalPath, sources);
    },
  };
};
