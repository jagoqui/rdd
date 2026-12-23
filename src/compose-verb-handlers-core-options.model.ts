import type { ReviewPortsOptions } from '#compose.model.ts';
import type { CapabilitiesDeclaration } from '#review-capabilities/domain/capabilities-declaration/capabilities-declaration.model.ts';
import type { VerbHandlers } from '#review-command/application/ports/verb-handlers.port.ts';

export interface CoreVerbHandlersOptions extends ReviewPortsOptions {
  readonly identity: Omit<CapabilitiesDeclaration, 'reviewerBackend'>;
  // Which channel records a granted consent; only the server's elicitation runner sets it.
  readonly consentChannel?: 'relay' | 'elicitation';
  // Directories whose repositories a review may target besides the workspace; absent means none.
  readonly allowRoots?: ReadonlyArray<string>;
}

export type CoreVerbHandlers = Pick<
  VerbHandlers,
  | 'mode'
  | 'capabilities'
  | 'assess'
  | 'status'
  | 'start'
  | 'acknowledge-approved'
  | 'validate'
  | 'invalidate'
  | 'abandon'
  | 'inspect-authority'
  | 'list-repositories'
  | 'reclaim'
  | 'reopen-results'
  | 'repair'
  | 'recover'
  | 'schema'
>;
