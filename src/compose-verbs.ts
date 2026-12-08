import { createCaptureVerbHandlers } from '#compose-verb-handlers-capture.ts';
import { createCoreVerbHandlers } from '#compose-verb-handlers-core.ts';
import type { VerbHandlersOptions } from '#compose-verbs.model.ts';
import type { VerbHandlers } from '#review-command/application/ports/verb-handlers.port.ts';

// Composition root of the whole verb table: the core verbs and the capture verbs share one set of process facts.
export const createVerbHandlers = (options: VerbHandlersOptions): VerbHandlers => ({
  ...createCoreVerbHandlers(options),
  ...createCaptureVerbHandlers(options),
});
