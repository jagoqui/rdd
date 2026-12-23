import {
  createAbandonHandler,
  createAcknowledgeHandler,
  createInspectAuthorityHandler,
  createInvalidateHandler,
  createListRepositoriesHandler,
  createReclaimHandler,
  createReopenResultsHandler,
  createRepairHandler,
  createValidateHandler,
} from '#compose-verb-handlers-core-authority.ts';
import type { CoreVerbHandlers, CoreVerbHandlersOptions } from '#compose-verb-handlers-core-options.model.ts';
import {
  createAssessHandler,
  createCapabilitiesHandler,
  createModeHandler,
  createSchemaHandler,
} from '#compose-verb-handlers-core-read.ts';
import { createRecoverHandler } from '#compose-verb-handlers-core-recover.ts';
import { createStartHandler, createStatusHandler } from '#compose-verb-handlers-core-review.ts';

// Composition root of the core verbs: each handler maps parsed flags to a use case input and its outcome to a verb result.
export const createCoreVerbHandlers = (options: CoreVerbHandlersOptions): CoreVerbHandlers => ({
  mode: createModeHandler(options),
  capabilities: createCapabilitiesHandler(options),
  assess: createAssessHandler(options),
  status: createStatusHandler(options),
  start: createStartHandler(options),
  'acknowledge-approved': createAcknowledgeHandler(options),
  validate: createValidateHandler(options),
  invalidate: createInvalidateHandler(options),
  abandon: createAbandonHandler(options),
  'inspect-authority': createInspectAuthorityHandler(options),
  'list-repositories': createListRepositoriesHandler(options),
  reclaim: createReclaimHandler(options),
  'reopen-results': createReopenResultsHandler(options),
  repair: createRepairHandler(options),
  recover: createRecoverHandler(options),
  schema: createSchemaHandler(),
});
