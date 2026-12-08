import { resolve } from 'node:path';

import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { ServerFacts } from '#compose-server.model.ts';
import { guardContractDigest } from '#compose-server-contract-digest.ts';
import { createServerIdentity } from '#compose-server-identity.ts';
import { PUBLISHED_SCHEMAS } from '#compose-verb-handlers-core-schemas.constants.ts';
import { createVerbHandlers } from '#compose-verbs.ts';
import { elicitConsent } from '#mcp-server/application/elicit-consent/elicit-consent.use-case.ts';
import { buildPublishedContract } from '#mcp-server/domain/published-contract/build-published-contract/build-published-contract.ts';
import { createFormConsentElicitor } from '#mcp-server/infrastructure/form-consent-elicitor/form-consent-elicitor.adapter.ts';
import { loadPublishedAssets } from '#mcp-server/infrastructure/published-assets/published-assets.adapter.ts';
import { createMcpServer } from '#mcp-server/presentation/create-mcp-server/create-mcp-server.ts';
import { runReviewCommand } from '#review-command/application/run-review-command/run-review-command.use-case.ts';
import { createNodeExclusiveFileWriter } from '#shared/infrastructure/node-exclusive-file-writer/node-exclusive-file-writer.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createSystemClock } from '#shared/infrastructure/system-clock/system-clock.adapter.ts';

// Composition root of the server: process facts in, an MCP server ready to connect to a transport out.
// The workspace is only resolved to a path here; the ports normalize it to the worktree root on the first call.
export const createReviewServer = (facts: ServerFacts): McpServer => {
  const options = {
    fs: createNodeRepositoryFs(),
    writer: createNodeExclusiveFileWriter(),
    env: facts.env,
    homeDir: facts.homeDir,
    worktree: resolve(facts.workspace),
    clock: createSystemClock(),
    fetch: facts.fetch,
    identity: createServerIdentity(facts),
  };
  const handlers = createVerbHandlers(options);
  // A second table that records the elicitation channel: only the answer of a form the human filled in reaches it.
  const elicitedHandlers = createVerbHandlers({ ...options, consentChannel: 'elicitation' });
  const contract = buildPublishedContract(loadPublishedAssets());
  const run = guardContractDigest((command) => runReviewCommand(handlers, command), contract.digest);
  // The elicitor needs the SDK server that is built with `run`, so it reads it back lazily.
  let server: McpServer | undefined;
  server = createMcpServer({
    name: facts.packageName,
    version: facts.packageVersion,
    run: elicitConsent({
      run,
      runElicited: (command) => runReviewCommand(elicitedHandlers, command),
      elicit: createFormConsentElicitor(() => server?.server),
    }),
    schemaNames: [...PUBLISHED_SCHEMAS.keys()],
    contract,
  });
  return server;
};
