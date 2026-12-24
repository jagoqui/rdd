import { refused } from '#compose-verb-handlers-core-result.ts';
import { CONSENT_SCHEMA_ID } from '#consent/domain/consent-envelope/consent-envelope.constants.ts';
import { resolveAllowedRepository } from '#cross-repository/application/resolve-allowed-repository/resolve-allowed-repository.use-case.ts';
import { pinRepository } from '#cross-repository/domain/pin-repository/pin-repository.ts';
import { createNodeRootsFs } from '#cross-repository/infrastructure/node-roots-fs/node-roots-fs.adapter.ts';
import type { VerbHandler, VerbHandlers, VerbResult } from '#review-command/application/ports/verb-handlers.port.ts';
import { VERB_NAMES } from '#review-command/domain/command-verb/command-verb.constants.ts';
import type { VerbName } from '#review-command/domain/command-verb/command-verb.model.ts';

const OPERATION_PREFIX = 'review.';

const NOT_SELECTABLE: ReadonlyArray<VerbName> = ['capabilities', 'list-repositories', 'schema'];

interface SelectorFacts {
  readonly worktree: string;
  readonly allowRoots?: ReadonlyArray<string>;
}

// Runs a verb against the allowed repository the caller named with `--repository`, rebuilding the verb table over
// that repository's root for this one call. The name is the only selector: it is resolved against the roots the server
// was started with, again on every call, and a refusal stops before any handler runs. Nothing is held between calls,
// so the review of repository B continues from the name its provider-issued tokens carry.
export const withRepositorySelector = (
  makeHandlers: (worktree: string) => VerbHandlers,
  facts: SelectorFacts,
): VerbHandlers => {
  const home = makeHandlers(facts.worktree);
  const ports = createNodeRootsFs();
  const selectable = VERB_NAMES.filter((verb) => !NOT_SELECTABLE.includes(verb));
  const accepts = (operation: string): boolean =>
    operation.startsWith(OPERATION_PREFIX) && selectable.some((verb) => `${OPERATION_PREFIX}${verb}` === operation);
  const pinned = (result: VerbResult, name: string): VerbResult => {
    const body = pinRepository(result.body, name, { accepts, consentSchema: CONSENT_SCHEMA_ID });
    return typeof body === 'object' && body !== null ? { ...result, body } : result;
  };
  const select =
    (verb: VerbName): VerbHandler =>
    async (invocation) => {
      const name = invocation.flags['repository'];
      if (name === undefined) {
        return home[verb](invocation);
      }
      const outcome = await resolveAllowedRepository(name, facts.allowRoots ?? [], ports);
      return outcome.kind === 'refused'
        ? refused(`review.${verb}`, { reason: outcome.reason, field: 'repository' })
        : pinned(await makeHandlers(outcome.root)[verb](invocation), name);
    };
  return { ...home, ...Object.fromEntries(selectable.map((verb) => [verb, select(verb)])) };
};
