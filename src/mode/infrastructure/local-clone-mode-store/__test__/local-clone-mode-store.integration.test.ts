import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { createOverrideRecord } from '#mode/domain/clone-override/create-override-record/create-override-record.ts';
import { createLocalCloneModeStore } from '#mode/infrastructure/local-clone-mode-store/local-clone-mode-store.adapter.ts';
import { createNodeExclusiveFileWriter } from '#shared/infrastructure/node-exclusive-file-writer/node-exclusive-file-writer.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';
import { FIXED_NOW } from '#testing/mocks/mode-ports.mock.ts';

const sandbox = createGitSandbox();
const store = createLocalCloneModeStore({ fs: createNodeRepositoryFs(), writer: createNodeExclusiveFileWriter() });
const first = createOverrideRecord({ generation: 1, mode: 'off' }, FIXED_NOW);
const second = createOverrideRecord({ generation: 2, previousRevision: first.revision, mode: 'inherit' }, FIXED_NOW);

const repositoryWithLinkedWorktree = (): { readonly main: string; readonly linked: string } => {
  const root = sandbox.makeTempDir('rdd-mode-clone-');
  const main = sandbox.initRepo(join(root, 'main'));
  sandbox.commitAll(main, 'initial');
  const linked = join(root, 'linked');
  sandbox.git(main, ['worktree', 'add', '-q', linked]);
  return { main, linked };
};

const modeDirectory = (main: string): string =>
  join(sandbox.gitCommonDir(main), 'rdd', 'review-mode', 'rar-authority', 'v1', 'rdd-mode');

afterAll(() => sandbox.cleanup());

describe('local clone mode store on a real repository', () => {
  it('publishes generations under the git common dir shared by every worktree of the clone', async () => {
    const { main, linked } = repositoryWithLinkedWorktree();

    await expect(store.readHead(linked)).resolves.toEqual({ kind: 'empty' });
    await expect(store.publish(linked, first)).resolves.toBe(true);
    await expect(store.publish(main, second)).resolves.toBe(true);

    await expect(store.readHead(main)).resolves.toEqual({ kind: 'record', record: second });
    await expect(store.readHead(linked)).resolves.toEqual({ kind: 'record', record: second });
    expect(readdirSync(modeDirectory(main)).toSorted()).toEqual(['gen-0000000001.json', 'gen-0000000002.json']);
    expect(readFileSync(join(modeDirectory(main), 'gen-0000000001.json'), 'utf8')).toMatch(/^\{"schema":/);
  });

  it('lets exactly one of two concurrent writers publish the same generation', async () => {
    const { main, linked } = repositoryWithLinkedWorktree();
    const rival = createOverrideRecord({ generation: 1, mode: 'inherit' }, FIXED_NOW);

    const results = await Promise.all([store.publish(main, first), store.publish(linked, rival)]);

    expect(results.toSorted()).toEqual([false, true]);
  });

  it('reports a head that was tampered with as corrupt', async () => {
    const { main } = repositoryWithLinkedWorktree();
    mkdirSync(modeDirectory(main), { recursive: true });
    writeFileSync(join(modeDirectory(main), 'gen-0000000004.json'), '{"schema":"rdd.rdd-mode-override/v1"}\n');

    await expect(store.readHead(main)).resolves.toEqual({ kind: 'corrupt', generation: 4 });
  });

  it('reports a directory outside any git repository', async () => {
    await expect(store.readHead(sandbox.makeTempDir('rdd-mode-plain-'))).resolves.toEqual({ kind: 'no-repository' });
  });
});
