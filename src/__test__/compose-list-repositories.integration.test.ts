import { join } from 'node:path';
import { newRepository } from '#__test__/compose-review.harness.ts';
import { run, sandbox } from '#__test__/compose-verb-handlers-core.fixture.ts';

afterAll(() => sandbox.cleanup());

describe('list-repositories verb over real repositories', () => {
  it('publishes the names of the git worktrees under the allowed roots and no path', async () => {
    const workspace = newRepository();
    const root = sandbox.makeTempDir('rdd-allowed-');
    sandbox.initRepo(join(root, 'service-a'));
    sandbox.initRepo(join(root, 'service-b'));

    const result = await run(workspace, ['list-repositories'], undefined, [root]);

    expect(result).toEqual({
      isError: false,
      body: {
        schema: 'rdd.review-repositories/v1',
        operation: 'review/list-repositories',
        repositories: [{ name: 'service-a' }, { name: 'service-b' }],
      },
    });
    expect(JSON.stringify(result.body)).not.toContain(root);
  });

  it('publishes an empty list when no root was allowed', async () => {
    expect(await run(newRepository(), ['list-repositories'])).toMatchObject({
      isError: false,
      body: { repositories: [] },
    });
  });

  it('refuses a root that does not exist with a typed code', async () => {
    const result = await run(newRepository(), ['list-repositories'], undefined, [
      join(sandbox.makeTempDir('rdd-x-'), 'gone'),
    ]);

    expect(result).toMatchObject({ isError: true, body: { code: 'root_unavailable' } });
  });

  it('refuses two repositories that would share a published name', async () => {
    const first = sandbox.makeTempDir('rdd-first-');
    const second = sandbox.makeTempDir('rdd-second-');
    sandbox.initRepo(join(first, 'twin'));
    sandbox.initRepo(join(second, 'twin'));

    const result = await run(newRepository(), ['list-repositories'], undefined, [first, second]);

    expect(result).toMatchObject({ isError: true, body: { code: 'repository_name_collision' } });
  });

  it('accepts no flag: the workspace and the roots are fixed when the server starts', async () => {
    expect(await run(newRepository(), ['list-repositories', '--cwd', '/x'])).toMatchObject({
      isError: true,
      body: { code: 'flag_forbidden' },
    });
    expect(await run(newRepository(), ['list-repositories', '--root', '/x'])).toMatchObject({
      isError: true,
      body: { code: 'flag_unknown' },
    });
  });
});
