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
