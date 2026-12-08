import { optionsFor, sandbox } from '#__test__/compose-verb-handlers-core.fixture.ts';
import { createVerbHandlers } from '#compose-verbs.ts';
import { runReviewCommand } from '#review-command/application/run-review-command/run-review-command.use-case.ts';
import { VERB_NAMES } from '#review-command/domain/command-verb/command-verb.constants.ts';

const worktree = () => sandbox.initRepo(sandbox.makeTempDir('rdd-verbs-'));

describe('createVerbHandlers', () => {
  it('answers every verb of the contract', () => {
    const handlers = createVerbHandlers({ ...optionsFor(worktree()), fetch: vi.fn() });

    expect(Object.keys(handlers).sort()).toEqual([...VERB_NAMES].sort());
  });

  it('serves a core verb and a capture verb from the same table', async () => {
    const handlers = createVerbHandlers({ ...optionsFor(worktree()), fetch: vi.fn() });

    const schema = await runReviewCommand(handlers, ['schema', '--name=rdd.review-status/v1']);
    const capture = await runReviewCommand(handlers, ['capture-refuter']);

    expect(schema.isError).toBe(false);
    expect(capture).toMatchObject({ isError: true, body: { operation: 'review.capture-refuter' } });
  });
});
