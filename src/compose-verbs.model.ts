import type { CoreVerbHandlersOptions } from '#compose-verb-handlers-core-options.model.ts';

export interface VerbHandlersOptions extends CoreVerbHandlersOptions {
  readonly fetch: typeof fetch;
}
