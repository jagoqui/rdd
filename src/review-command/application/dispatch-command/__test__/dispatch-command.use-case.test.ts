import { dispatchCommand } from '#review-command/application/dispatch-command/dispatch-command.use-case.ts';
import type { VerbHandler, VerbHandlers } from '#review-command/application/ports/verb-handlers.port.ts';

const setup = () => {
  const calls: Array<string> = [];
  const recording =
    (verb: string): VerbHandler =>
    async ({ flags }) => {
      calls.push(`${verb}:${JSON.stringify(flags)}`);
      return { isError: false, body: { verb } };
    };
  const handlers: VerbHandlers = {
    mode: recording('mode'),
    capabilities: recording('capabilities'),
    assess: recording('assess'),
    status: recording('status'),
    start: recording('start'),
    'capture-result': recording('capture-result'),
    'capture-refuter': recording('capture-refuter'),
    'capture-correction-plan': recording('capture-correction-plan'),
    'capture-validation': recording('capture-validation'),
    'capture-unachievable': recording('capture-unachievable'),
    'acknowledge-approved': recording('acknowledge-approved'),
    validate: recording('validate'),
    invalidate: recording('invalidate'),
    abandon: recording('abandon'),
    'inspect-authority': recording('inspect-authority'),
    'list-repositories': recording('list-repositories'),
    reclaim: recording('reclaim'),
    'reopen-results': recording('reopen-results'),
    repair: recording('repair'),
    recover: recording('recover'),
    schema: recording('schema'),
  };
  return { handlers, calls };
};

describe('dispatchCommand', () => {
  it('runs only the handler of the parsed verb with its flags and returns its result', async () => {
    const { handlers, calls } = setup();

    await expect(dispatchCommand(handlers, ['review.start', '--agent=claude'])).resolves.toEqual({
      kind: 'completed',
      verb: 'start',
      result: { isError: false, body: { verb: 'start' } },
    });
    expect(calls).toEqual(['start:{"agent":"claude"}']);
  });

  it('reports a handler that throws with the verb, the flags and the error', async () => {
    const { handlers } = setup();
    const boom = new Error('boom');
    const throwing: VerbHandlers = {
      ...handlers,
      assess: async () => {
        throw boom;
      },
    };

    await expect(dispatchCommand(throwing, ['assess', '--base-ref=main'])).resolves.toEqual({
      kind: 'threw',
      verb: 'assess',
      flags: { 'base-ref': 'main' },
      error: boom,
    });
  });

  it('returns the rejection without calling any handler', async () => {
    const { handlers, calls } = setup();

    await expect(dispatchCommand(handlers, ['start', '--cwd=/x'])).resolves.toEqual({
      kind: 'rejected',
      code: 'flag_forbidden',
      detail: 'cwd',
    });
    await expect(dispatchCommand(handlers, [])).resolves.toEqual({ kind: 'rejected', code: 'command_empty' });
    expect(calls).toEqual([]);
  });
});
