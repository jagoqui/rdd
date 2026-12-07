import type { ReviewCommandRunner } from '#mcp-server/application/ports/review-command-runner.port.ts';
import type { PublishedContract } from '#mcp-server/domain/published-contract/published-contract.model.ts';

export interface ResourcePorts {
  readonly run: ReviewCommandRunner;
  readonly schemaNames: ReadonlyArray<string>;
  readonly contract: PublishedContract;
}

export type ResourceOutcome =
  | { readonly kind: 'found'; readonly uri: string; readonly mimeType: string; readonly text: string }
  | { readonly kind: 'unknown' };
