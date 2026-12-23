import { guardWorkspace } from '#compose-workspace-gate.ts';
import type { WorkspaceConnector } from '#mirror/application/ports/workspace-connector.port.ts';
import type { VerbHandler, VerbHandlers } from '#review-command/application/ports/verb-handlers.port.ts';
import type { VerbName } from '#review-command/domain/command-verb/command-verb.model.ts';

const OK = { isError: false, body: { ok: true } };
const tableOf = () => {
  const calls: Array<string> = [];
  const spy =
    (verb: VerbName): VerbHandler =>
    async () => {
      calls.push(verb);
      return OK;
    };
  const handlers: VerbHandlers = {
    mode: spy('mode'),
    capabilities: spy('capabilities'),
    assess: spy('assess'),
    status: spy('status'),
    start: spy('start'),
    'capture-result': spy('capture-result'),
    'capture-refuter': spy('capture-refuter'),
    'capture-correction-plan': spy('capture-correction-plan'),
    'capture-validation': spy('capture-validation'),
    'capture-unachievable': spy('capture-unachievable'),
    'acknowledge-approved': spy('acknowledge-approved'),
    validate: spy('validate'),
    invalidate: spy('invalidate'),
    abandon: spy('abandon'),
    'inspect-authority': spy('inspect-authority'),
    'list-repositories': spy('list-repositories'),
    reclaim: spy('reclaim'),
    'reopen-results': spy('reopen-results'),
    repair: spy('repair'),
    recover: spy('recover'),
    schema: spy('schema'),
  };
  return { calls, handlers };
};
const connector = (isActive: WorkspaceConnector['isActive']): WorkspaceConnector => ({ isActive });

describe('guardWorkspace', () => {
  it('returns the table untouched when no connector probe was composed (local stdio)', () => {
    const { handlers } = tableOf();
    expect(guardWorkspace(handlers, undefined)).toBe(handlers);
  });

  it('delegates every verb while the connector is active', async () => {
    const { handlers, calls } = tableOf();
    const guarded = guardWorkspace(
      handlers,
      connector(async () => true),
    );
    await guarded.capabilities({ flags: {} });
    await guarded.start({ flags: {} });
    expect(calls).toEqual(['capabilities', 'start']);
  });

  it.each([
    'capabilities',
    'start',
    'capture-result',
    'acknowledge-approved',
    'invalidate',
    'abandon',
    'reclaim',
    'reopen-results',
    'repair',
    'recover',
  ] as const)('stops %s with workspace_unavailable and never reaches the handler without a connector', async (verb) => {
    const { handlers, calls } = tableOf();
    const result = await guardWorkspace(
      handlers,
      connector(async () => false),
    )[verb]({ flags: {} });
    expect(result.isError).toBe(true);
    expect(result.body).toMatchObject({ operation: `review.${verb}`, code: 'workspace_unavailable' });
    expect(calls).toEqual([]);
  });

  it('stops mode enable and disable but lets mode status read', async () => {
    const { handlers, calls } = tableOf();
    const guarded = guardWorkspace(
      handlers,
      connector(async () => false),
    );
    expect((await guarded.mode({ flags: { action: 'enable', scope: 'global' } })).isError).toBe(true);
    expect((await guarded.mode({ flags: { action: 'disable', scope: 'global' } })).isError).toBe(true);
    expect((await guarded.mode({ flags: { action: 'status' } })).isError).toBe(false);
    expect(calls).toEqual(['mode']);
  });

  it('leaves the read-only verbs that need no connector answer as before', async () => {
    const { handlers, calls } = tableOf();
    const guarded = guardWorkspace(
      handlers,
      connector(async () => false),
    );
    await guarded.schema({ flags: {} });
    await guarded.validate({ flags: {} });
    expect(calls).toEqual(['schema', 'validate']);
  });

  it('fails closed when the probe cannot answer', async () => {
    const { handlers, calls } = tableOf();
    const guarded = guardWorkspace(
      handlers,
      connector(() => Promise.reject(new Error('gateway down'))),
    );
    expect((await guarded.start({ flags: {} })).body).toMatchObject({ code: 'workspace_unavailable' });
    expect(calls).toEqual([]);
  });
});
