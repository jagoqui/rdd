import type { UntrackedDeclaration } from '#shared/domain/untracked-declaration/untracked-declaration.model.ts';
import { discoverUntracked } from '#snapshot/application/discover-untracked/discover-untracked.use-case.ts';
import type {
  ResolveUntrackedScopeRequest,
  UntrackedScopeOutcome,
} from '#snapshot/application/resolve-untracked-scope/resolve-untracked-scope.model.ts';
import { inventoryDigest } from '#snapshot/domain/untracked/inventory-digest/inventory-digest.ts';
import { UntrackedScopeRefusalError } from '#snapshot/domain/untracked/untracked-scope-refusal-error/untracked-scope-refusal.error.ts';

const applyDeclaration = (
  inventory: ReadonlyArray<string>,
  declaration: UntrackedDeclaration,
): UntrackedScopeOutcome => {
  if (declaration.expectedInventory !== inventoryDigest(inventory)) {
    return { kind: 'refused', reason: 'stale_untracked_inventory' };
  }
  if (declaration.paths.some((path) => !inventory.includes(path))) {
    return { kind: 'refused', reason: 'intended_untracked_ineligible' };
  }
  return { kind: 'declared', intended: declaration.scope === 'select' ? [...declaration.paths] : [] };
};

// Decides what the untracked files of a worktree mean for a candidate: nothing to declare, a declaration to ask for,
// a declaration that holds, or a refusal. The inventory comes from the injected file system, never from the git binary.
export const resolveUntrackedScope = async (request: ResolveUntrackedScopeRequest): Promise<UntrackedScopeOutcome> => {
  const { declaration, ...discovery } = request;
  let inventory: Array<string>;
  try {
    inventory = await discoverUntracked(discovery);
  } catch (error) {
    if (error instanceof UntrackedScopeRefusalError) {
      return { kind: 'refused', reason: 'untracked_scope_undiscoverable' };
    }
    throw error;
  }
  if (declaration !== undefined) {
    return applyDeclaration(inventory, declaration);
  }
  return inventory.length === 0
    ? { kind: 'none' }
    : { kind: 'required', inventory, digest: inventoryDigest(inventory) };
};
