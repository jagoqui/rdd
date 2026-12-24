import { realpathSync } from 'node:fs';
import { join } from 'node:path';
import { newRepository } from '#__test__/compose-review.harness.ts';
import { sandbox } from '#__test__/compose-verb-handlers-core.fixture.ts';
import { withRepositorySelector } from '#compose-repository-selector.ts';
import type { VerbHandler, VerbHandlers } from '#review-command/application/ports/verb-handlers.port.ts';

afterAll(() => sandbox.cleanup());

const everyVerb = (handler: VerbHandler): VerbHandlers => ({
  mode: handler,
  capabilities: handler,
  assess: handler,
  status: handler,
  start: handler,
  'capture-result': handler,
  'capture-refuter': handler,
  'capture-correction-plan': handler,
  'capture-validation': handler,
  'capture-unachievable': handler,
  'acknowledge-approved': handler,
  validate: handler,
  invalidate: handler,
  abandon: handler,
  'inspect-authority': handler,
  'list-repositories': handler,
  reclaim: handler,
  'reopen-results': handler,
  repair: handler,
  recover: handler,
  schema: handler,
});

const tableFor =
  (seen: Array<string>) =>
  (worktree: string): VerbHandlers =>
    everyVerb(async () => {
      seen.push(worktree);
      return { isError: false, body: { ran: true } };
    });

describe('repository selector', () => {
  it('runs the verb against the named allowed repository instead of the workspace', async () => {
    const workspace = newRepository();
    const root = sandbox.makeTempDir('rdd-allowed-');
    sandbox.initRepo(join(root, 'service-b'));
    const seen: Array<string> = [];
    const handlers = withRepositorySelector(tableFor(seen), { worktree: workspace, allowRoots: [root] });

    const result = await handlers.status({ flags: { repository: 'service-b' } });

    expect(result).toEqual({ isError: false, body: { ran: true } });
    expect(seen).toEqual([realpathSync.native(join(root, 'service-b'))]);
  });

  it('keeps the workspace when no repository is named', async () => {
    const workspace = newRepository();
    const seen: Array<string> = [];
    const handlers = withRepositorySelector(tableFor(seen), { worktree: workspace, allowRoots: [] });

    await handlers.status({ flags: {} });

    expect(seen).toEqual([workspace]);
  });

  it.each([
    ['an unknown name', 'nope', 'repository_unknown'],
    ['a path instead of a name', '../etc', 'repository_unknown'],
  ])('refuses %s with a typed code and runs nothing', async (_label, name, code) => {
    const root = sandbox.makeTempDir('rdd-allowed-');
    sandbox.initRepo(join(root, 'service-b'));
    const seen: Array<string> = [];
    const handlers = withRepositorySelector(tableFor(seen), { worktree: newRepository(), allowRoots: [root] });

    const result = await handlers.start({ flags: { repository: name } });

    expect(result).toMatchObject({ isError: true, body: { code, operation: 'review.start' } });
    expect(seen).toEqual([]);
  });

  it('refuses a repository when the server allowed no root', async () => {
    const handlers = withRepositorySelector(tableFor([]), { worktree: newRepository() });

    expect(await handlers.start({ flags: { repository: 'service-b' } })).toMatchObject({
      isError: true,
      body: { code: 'repository_unknown' },
    });
  });

  it('never selects a repository for the verbs that take none', async () => {
    const seen: Array<string> = [];
    const handlers = withRepositorySelector(tableFor(seen), { worktree: newRepository(), allowRoots: [] });

    await handlers['list-repositories']({ flags: { repository: 'x' } });
    await handlers.capabilities({ flags: { repository: 'x' } });

    expect(seen).toHaveLength(2);
  });
});
