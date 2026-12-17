import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { createDynamicImportConnectorLoader } from '#remote-connector/infrastructure/dynamic-import-connector-loader/dynamic-import-connector-loader.adapter.ts';

describe('createDynamicImportConnectorLoader', () => {
  let directory: string;

  beforeEach(async () => {
    directory = await mkdtemp(join(tmpdir(), 'rdd-connector-'));
  });

  afterEach(async () => {
    await rm(directory, { recursive: true, force: true });
  });

  const moduleAt = async (name: string, source: string): Promise<string> => {
    const path = join(directory, name);
    await writeFile(path, source);
    return path;
  };

  it('loads an ES module by absolute path and returns its exports', async () => {
    const path = await moduleAt('by-path.mjs', 'export const marker = "built";');
    const loaded = await createDynamicImportConnectorLoader().load({ location: path, isUrl: false });
    expect(loaded).toMatchObject({ marker: 'built' });
  });

  it('loads an ES module by file URL', async () => {
    const path = await moduleAt('by-url.mjs', 'export const answer = 42;');
    const loaded = await createDynamicImportConnectorLoader().load({
      location: pathToFileURL(path).href,
      isUrl: true,
    });
    expect(loaded).toMatchObject({ answer: 42 });
  });

  it('rejects with the import error when the file does not exist', async () => {
    await expect(
      createDynamicImportConnectorLoader().load({ location: join(directory, 'missing.mjs'), isUrl: false }),
    ).rejects.toThrow();
  });

  it('rejects when the module throws while it is evaluated', async () => {
    const path = await moduleAt('throws.mjs', 'throw new Error("evaluation failed");');
    await expect(createDynamicImportConnectorLoader().load({ location: path, isUrl: false })).rejects.toThrow(
      'evaluation failed',
    );
  });
});
