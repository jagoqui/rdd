import type { RepositoryFs } from '#shared/application/ports/repository-fs.port.ts';

const decoder = new TextDecoder();

export const readTextFile = async (fs: RepositoryFs, path: string): Promise<string | undefined> => {
  const bytes = await fs.readFileIfExists(path);
  return bytes === undefined ? undefined : decoder.decode(bytes);
};
