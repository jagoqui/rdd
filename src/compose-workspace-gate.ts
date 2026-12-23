import { refused } from '#compose-verb-handlers-core-result.ts';
import type { WorkspaceConnector } from '#mirror/application/ports/workspace-connector.port.ts';
import type { VerbHandler, VerbHandlers } from '#review-command/application/ports/verb-handlers.port.ts';
import type { VerbName } from '#review-command/domain/command-verb/command-verb.model.ts';
import { isMutatingVerb } from '#review-command/domain/command-verb/is-mutating-verb/is-mutating-verb.ts';

const REASON = 'workspace_unavailable';

const active = (connector: WorkspaceConnector): Promise<boolean> => connector.isActive().catch(() => false);

// RF-T8: a gateway session without an active connector has no workspace. `capabilities` reports it and the verbs that
// mutate stop with the typed code before any handler runs, so nothing is read or written. Read-only verbs that need
// the workspace keep failing in their own way. The wrapper exists only when a connector probe was composed (a gateway
// session); local stdio has none and its table is returned untouched.
export const guardWorkspace = (handlers: VerbHandlers, connector: WorkspaceConnector | undefined): VerbHandlers => {
  if (connector === undefined) {
    return handlers;
  }
  const guard =
    (verb: VerbName): VerbHandler =>
    async (invocation) =>
      (verb === 'capabilities' || isMutatingVerb(verb, invocation.flags)) && !(await active(connector))
        ? refused(`review.${verb}`, { reason: REASON })
        : handlers[verb](invocation);
  return {
    ...handlers,
    capabilities: guard('capabilities'),
    mode: guard('mode'),
    start: guard('start'),
    'capture-result': guard('capture-result'),
    'capture-refuter': guard('capture-refuter'),
    'capture-correction-plan': guard('capture-correction-plan'),
    'capture-validation': guard('capture-validation'),
    'capture-unachievable': guard('capture-unachievable'),
    'acknowledge-approved': guard('acknowledge-approved'),
    invalidate: guard('invalidate'),
    abandon: guard('abandon'),
    reclaim: guard('reclaim'),
    'reopen-results': guard('reopen-results'),
    repair: guard('repair'),
    recover: guard('recover'),
  };
};
