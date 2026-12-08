import type { JsonFileReading } from '#reviewer-backend/infrastructure/local-reviewer-settings-source/local-reviewer-settings-source.model.ts';
import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

const decoder = new TextDecoder();

export const readJsonFile = async (fs: RepositoryFs, path: string, maxBytes: number): Promise<JsonFileReading> => {
  const stat = await fs.lstat(path);
  if (stat === undefined) {
    return { kind: 'absent' };
  }
  if (stat.kind !== 'file' || stat.size > maxBytes) {
    return { kind: 'invalid' };
  }
  try {
    return { kind: 'valid', value: JSON.parse(decoder.decode(await fs.readFile(path))) };
  } catch {
    return { kind: 'invalid' };
  }
};
