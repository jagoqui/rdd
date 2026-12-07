import type { ReviewPortsOptions } from '#compose.model.ts';
import type { CapabilitiesDeclaration } from '#review-capabilities/domain/capabilities-declaration/capabilities-declaration.model.ts';
import type { VerbHandlers } from '#review-command/application/ports/verb-handlers.port.ts';

export interface CoreVerbHandlersOptions extends ReviewPortsOptions {
  readonly identity: Omit<CapabilitiesDeclaration, 'reviewerBackend'>;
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
  | 'schema'
>;
