import { listAllowedRepositories } from '#cross-repository/application/list-allowed-repositories/list-allowed-repositories.use-case.ts';
import type { AllowedRootsPorts } from '#cross-repository/application/ports/allowed-roots-ports.port.ts';
import type { ListRepositoriesOutcome } from '#cross-repository/domain/allowed-repository/allowed-repository.model.ts';
import {
  LIST_REPOSITORIES_OPERATION_ID,
  REPOSITORIES_SCHEMA_ID,
} from '#cross-repository/domain/repositories-wire/repositories-wire.constants.ts';

// Read-only: it lists and publishes names, nothing else. With no allowed root the list is simply empty.
export const listRepositories = async (
  roots: ReadonlyArray<string>,
  ports: AllowedRootsPorts,
): Promise<ListRepositoriesOutcome> => {
  const listed = await listAllowedRepositories(roots, ports);
  if (listed.kind === 'refused') {
    return listed;
  }
  return {
    kind: 'listed',
    wire: {
      schema: REPOSITORIES_SCHEMA_ID,
      operation: LIST_REPOSITORIES_OPERATION_ID,
      repositories: listed.repositories.map(({ name }) => ({ name })),
    },
  };
};
