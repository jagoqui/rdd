import { isWithinRoot } from '#cross-repository/application/is-within-root/is-within-root.ts';
import { listAllowedRepositories } from '#cross-repository/application/list-allowed-repositories/list-allowed-repositories.use-case.ts';
import type { AllowedRootsPorts } from '#cross-repository/application/ports/allowed-roots-ports.port.ts';
import type {
  ResolveOutcome,
  RootRefusal,
} from '#cross-repository/domain/allowed-repository/allowed-repository.model.ts';

const refuse = (reason: RootRefusal['reason'], detail: string): RootRefusal => ({ kind: 'refused', reason, detail });

// Selects a repository by published name, never by path, and re-resolves it right now: a link swapped in since the
// listing must not carry the review out of the allowed roots.
export const resolveAllowedRepository = async (
  name: string,
  roots: ReadonlyArray<string>,
  ports: AllowedRootsPorts,
): Promise<ResolveOutcome> => {
  const listed = await listAllowedRepositories(roots, ports);
  if (listed.kind === 'refused') {
    return listed;
  }
  const entry = listed.repositories.find((repository) => repository.name === name);
  if (entry === undefined) {
    return refuse('repository_unknown', `no allowed repository is named '${name}'`);
  }
  const root = await ports.realpath(entry.root).catch(() => undefined);
  const realRoots = await Promise.all(roots.map((requested) => ports.realpath(requested).catch(() => undefined)));
  const inside =
    root !== undefined && realRoots.some((allowed) => allowed !== undefined && isWithinRoot(allowed, root));
  return inside
    ? { kind: 'resolved', name, root }
    : refuse('root_escape', `repository '${name}' resolves outside the allowed roots`);
};
