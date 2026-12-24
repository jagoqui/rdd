import type { VerbHandler, VerbHandlers } from '#review-command/application/ports/verb-handlers.port.ts';
import { runReviewCommand } from '#review-command/application/run-review-command/run-review-command.use-case.ts';

const ok: VerbHandler = async () => ({ isError: false, body: { done: true } });

const handlersWith = (overrides: Partial<VerbHandlers>): VerbHandlers => ({
  mode: ok,
  capabilities: ok,
  assess: ok,
  status: ok,
  start: ok,
  'capture-result': ok,
  'capture-refuter': ok,
  'capture-correction-plan': ok,
  'capture-validation': ok,
  'capture-unachievable': ok,
  'acknowledge-approved': ok,
  validate: ok,
  invalidate: ok,
  abandon: ok,
  'inspect-authority': ok,
  'list-repositories': ok,
  reclaim: ok,
  'reopen-results': ok,
  repair: ok,
  recover: ok,
  schema: ok,
  ...overrides,
});

describe('runReviewCommand', () => {
  it('returns the handler result untouched', async () => {
    await expect(runReviewCommand(handlersWith({}), ['assess'])).resolves.toEqual({
      isError: false,
      body: { done: true },
    });
  });

  it('turns a rejected command into a failure envelope for review.command', async () => {
    const result = await runReviewCommand(handlersWith({}), ['status', '--cwd=/x']);

    expect(result.isError).toBe(true);
    expect(result.body).toMatchObject({
      schema: 'rdd.review-integration.failure/v2',
      operation: 'review.command',
      code: 'flag_forbidden',
      message: 'The flag is not accepted: the workspace is fixed when the server starts [cwd].',
    });
  });

  it('leaves the detail out when the rejection has none', async () => {
    const result = await runReviewCommand(handlersWith({}), []);

    expect(result.body).toMatchObject({
      operation: 'review.command',
      code: 'command_empty',
      message: 'The command has no tokens.',
    });
  });

  it('turns a typed error thrown by a handler into a failure envelope for that verb without leaking its message', async () => {
    const thrown = Object.assign(new Error('record /home/user/.git/rdd is unreadable'), {
      code: 'review_state_corrupt',
    });
    const handlers = handlersWith({
      status: async () => {
        throw thrown;
      },
    });

    const result = await runReviewCommand(handlers, ['status', '--lineage=review-a']);

    expect(result.isError).toBe(true);
    expect(result.body).toMatchObject({
      operation: 'review.status',
      code: 'review_state_corrupt',
      lineage_id: 'review-a',
    });
    expect(JSON.stringify(result.body)).not.toContain('/home/user');
  });

  it('maps an unexpected throw to internal_error', async () => {
    const handlers = handlersWith({
      assess: async () => {
        throw new Error('boom');
      },
    });

    const result = await runReviewCommand(handlers, ['assess']);

    expect(result.body).toMatchObject({ operation: 'review.assess', code: 'internal_error' });
  });
});
