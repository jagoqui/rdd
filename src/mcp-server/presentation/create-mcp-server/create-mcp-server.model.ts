import type { ReviewCommandRunner } from '#mcp-server/application/ports/review-command-runner.port.ts';
import type { PublishedContract } from '#mcp-server/domain/published-contract/published-contract.model.ts';

export interface McpServerDeps {
  readonly name: string;
  readonly version: string;
  readonly run: ReviewCommandRunner;
  readonly schemaNames: ReadonlyArray<string>;
  readonly contract: PublishedContract;
  // The single-file HTML of the optional status view; absent means the server never offers one.
  readonly statusViewHtml?: string;
}
