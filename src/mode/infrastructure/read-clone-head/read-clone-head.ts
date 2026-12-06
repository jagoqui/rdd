import { join } from 'node:path';

import type { CloneHead } from '#mode/domain/clone-override/clone-override.model.ts';
import { decodeOverrideRecord } from '#mode/domain/clone-override/decode-override-record/decode-override-record.ts';
import { generationFileName } from '#mode/domain/clone-override/generation-file-name/generation-file-name.ts';
import { parseGenerationFileName } from '#mode/domain/clone-override/parse-generation-file-name/parse-generation-file-name.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

const highestGeneration = (names: ReadonlyArray<string>): number =>
  names.reduce((highest, name) => Math.max(highest, parseGenerationFileName(name) ?? 0), 0);

export const readCloneHead = async (fs: RepositoryFs, directory: string): Promise<CloneHead> => {
  if ((await fs.lstat(directory)) === undefined) {
    return { kind: 'empty' };
  }
  const generation = highestGeneration(await fs.readdir(directory));
  if (generation === 0) {
    return { kind: 'empty' };
  }
  const record = decodeOverrideRecord(await fs.readFile(join(directory, generationFileName(generation))), generation);
  return record === undefined ? { kind: 'corrupt', generation } : { kind: 'record', record };
};
