import { randomBytes, randomUUID } from 'node:crypto';
import { resolve } from 'node:path';

import type { McpServer } from '@modelcontextprotocol/server';
import { composeRemote } from '#compose-remote.ts';
import { withRepositorySelector } from '#compose-repository-selector.ts';
import type { ServerFacts } from '#compose-server.model.ts';
import { guardContractDigest } from '#compose-server-contract-digest.ts';
import { createServerIdentity } from '#compose-server-identity.ts';
import { observeCommands } from '#compose-telemetry.ts';
import { PUBLISHED_SCHEMAS } from '#compose-verb-handlers-core-schemas.constants.ts';
import { createVerbHandlers } from '#compose-verbs.ts';
import { guardWorkspace } from '#compose-workspace-gate.ts';
import { connectReviewer } from '#mcp-server/application/connect-reviewer/connect-reviewer.use-case.ts';
import { elicitConsent } from '#mcp-server/application/elicit-consent/elicit-consent.use-case.ts';
import { buildPublishedContract } from '#mcp-server/domain/published-contract/build-published-contract/build-published-contract.ts';
import { createFormConsentElicitor } from '#mcp-server/infrastructure/form-consent-elicitor/form-consent-elicitor.adapter.ts';
import { createLoopbackConnectPage } from '#mcp-server/infrastructure/loopback-connect-page/loopback-connect-page.adapter.ts';
import { loadPublishedAssets } from '#mcp-server/infrastructure/published-assets/published-assets.adapter.ts';
import { createSystemScheduler } from '#mcp-server/infrastructure/system-scheduler/system-scheduler.adapter.ts';
import { createUrlConnectionElicitor } from '#mcp-server/infrastructure/url-connection-elicitor/url-connection-elicitor.adapter.ts';
import { createMcpServer } from '#mcp-server/presentation/create-mcp-server/create-mcp-server.ts';
import { runReviewCommand } from '#review-command/application/run-review-command/run-review-command.use-case.ts';
import { createEnvReviewerCredentials } from '#reviewer-backend/infrastructure/env-reviewer-credentials/env-reviewer-credentials.adapter.ts';
import { createFallbackCredentialStore } from '#reviewer-backend/infrastructure/fallback-credential-store/fallback-credential-store.adapter.ts';
import { createFileCredentialStore } from '#reviewer-backend/infrastructure/file-credential-store/file-credential-store.adapter.ts';
import { reviewerKeyFilePath } from '#reviewer-backend/infrastructure/file-credential-store/reviewer-key-file-path.ts';
import { createLayeredReviewerCredentials } from '#reviewer-backend/infrastructure/layered-reviewer-credentials/layered-reviewer-credentials.adapter.ts';
import { createNodeCommandRunner } from '#reviewer-backend/infrastructure/node-command-runner/node-command-runner.adapter.ts';
import { createOsKeychainCredentialStore } from '#reviewer-backend/infrastructure/os-keychain-credential-store/os-keychain-credential-store.adapter.ts';
import { createNodeExclusiveFileWriter } from '#shared/infrastructure/node-exclusive-file-writer/node-exclusive-file-writer.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createSystemClock } from '#shared/infrastructure/system-clock/system-clock.adapter.ts';
import { createOtlpHttpSink } from '#telemetry/infrastructure/otlp-http-sink/otlp-http-sink.adapter.ts';

const CONNECT_TOKEN_BYTES = 32;

// Composition root of the server: process facts in, an MCP server ready to connect to a transport out.
// The workspace is only resolved to a path here; the ports normalize it to the worktree root on the first call.
export const createReviewServer = (facts: ServerFacts): McpServer => {
  // D8: the key comes from the environment first, then from the OS keychain; one object serves every composition site.
  const osKeychain = createOsKeychainCredentialStore({
    platform: facts.platform,
    runner: facts.commandRunner ?? createNodeCommandRunner(),
  });
  // Linux without a secret service falls back to an owner-only file; macOS and Windows have a native store.
  const keychain =
    facts.platform === 'linux'
      ? createFallbackCredentialStore(
          osKeychain,
          createFileCredentialStore({ path: reviewerKeyFilePath(facts.env, facts.homeDir) }),
        )
      : osKeychain;
  const credentials = createLayeredReviewerCredentials([createEnvReviewerCredentials(facts.env), keychain]);
  // RF-O: content-free telemetry; the sink is a no-op unless a collector endpoint is configured.
  const sink = createOtlpHttpSink({ env: facts.env, fetch: facts.fetch });
  const clock = createSystemClock();
  const telemetry = { sink, clock };
  const remote = facts.remote === undefined ? undefined : composeRemote(facts.remote);
  const options = {
    fs: remote?.fs ?? createNodeRepositoryFs(),
    writer: remote?.writer ?? createNodeExclusiveFileWriter(),
    ...(remote === undefined ? {} : { remote: remote.remote }),
    env: facts.env,
    homeDir: facts.homeDir,
    worktree: resolve(facts.workspace),
    // A gateway session allows no repository, and does not list the local roots either (D1).
    ...(facts.allowRoots === undefined || remote !== undefined ? {} : { allowRoots: facts.allowRoots }),
    clock,
    telemetry: sink,
    fetch: facts.fetch,
    identity: createServerIdentity(facts),
    credentials,
  };
  // `--repository <name>` runs a verb against an allowed repository; a gateway session has none to allow (D1).
  const selection = { worktree: options.worktree, allowRoots: options.allowRoots ?? [] };
  const handlers = guardWorkspace(
    withRepositorySelector((worktree) => createVerbHandlers({ ...options, worktree }), selection),
    facts.connector,
  );
  // A second table that records the elicitation channel: only the answer of a form the human filled in reaches it.
  const elicitedHandlers = guardWorkspace(
    withRepositorySelector(
      (worktree) => createVerbHandlers({ ...options, worktree, consentChannel: 'elicitation' }),
      selection,
    ),
    facts.connector,
  );
  const contract = buildPublishedContract(loadPublishedAssets());
  const run = observeCommands(
    guardContractDigest((command) => runReviewCommand(handlers, command), contract.digest),
    telemetry,
  );
  // The elicitor needs the SDK server that is built with `run`, so it reads it back lazily.
  let server: McpServer | undefined;
  server = createMcpServer({
    name: facts.packageName,
    version: facts.packageVersion,
    run: connectReviewer({
      run: elicitConsent({
        run,
        runElicited: observeCommands((command) => runReviewCommand(elicitedHandlers, command), telemetry),
        elicit: createFormConsentElicitor(() => server?.server),
      }),
      connect: createLoopbackConnectPage({
        store: keychain,
        scheduler: createSystemScheduler(),
        newToken: () => randomBytes(CONNECT_TOKEN_BYTES).toString('base64url'),
      }),
      urlElicitor: createUrlConnectionElicitor(() => server?.server),
      newElicitationId: randomUUID,
    }),
    schemaNames: [...PUBLISHED_SCHEMAS.keys()],
    contract,
    ...(facts.statusViewHtml === undefined ? {} : { statusViewHtml: facts.statusViewHtml }),
  });
  return server;
};
