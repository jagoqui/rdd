import type { ReviewPortsOptions } from '#compose.model.ts';
import type { CapabilitiesDeclaration } from '#review-capabilities/domain/capabilities-declaration/capabilities-declaration.model.ts';
import type { VerbHandlers } from '#review-command/application/ports/verb-handlers.port.ts';

export interface CoreVerbHandlersOptions extends ReviewPortsOptions {
  readonly identity: Omit<CapabilitiesDeclaration, 'reviewerBackend'>;
  // Which channel records a granted consent; only the server's elicitation runner sets it.
  readonly consentChannel?: 'relay' | 'elicitation';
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
  | 'reclaim'
  | 'reopen-results'
  | 'repair'
  | 'recover'
  | 'schema'
>;
