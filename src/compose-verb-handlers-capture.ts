import type { CapturePortsOptions } from '#compose.model.ts';
import type { CaptureVerbName } from '#compose-verb-handlers-capture-flags.model.ts';
import { parseBinding, parseHash, parsePlan, parseSlot } from '#compose-verb-handlers-capture-flags.ts';
import { respond } from '#compose-verb-handlers-capture-respond.ts';
import { createUnachievableHandler } from '#compose-verb-handlers-capture-unachievable.ts';
import { captureCorrectionPlan } from '#review-capture/application/capture/capture-correction-plan/capture-correction-plan.ts';
import { captureLens } from '#review-capture/application/capture/capture-lens/capture-lens.ts';
import { captureRefuter } from '#review-capture/application/capture/capture-refuter/capture-refuter.ts';
import { captureValidation } from '#review-capture/application/capture/capture-validation/capture-validation.ts';
import { toCaptureCorrectionPlanWire } from '#review-capture/domain/capture-wire/to-capture-correction-plan-wire/to-capture-correction-plan-wire.ts';
import { toCaptureLensWire } from '#review-capture/domain/capture-wire/to-capture-lens-wire/to-capture-lens-wire.ts';
import { toCaptureRefuterWire } from '#review-capture/domain/capture-wire/to-capture-refuter-wire/to-capture-refuter-wire.ts';
import { toCaptureValidationWire } from '#review-capture/domain/capture-wire/to-capture-validation-wire/to-capture-validation-wire.ts';
import type { VerbHandlers } from '#review-command/application/ports/verb-handlers.port.ts';

// Composition root for the five capture verbs: flags become a use-case request, the outcome becomes a typed wire.
export const createCaptureVerbHandlers = (options: CapturePortsOptions): Pick<VerbHandlers, CaptureVerbName> => ({
  'capture-result': ({ flags }) =>
    respond(options, 'capture-result', parseSlot(flags), async (ports, slot) =>
      toCaptureLensWire(slot.lineage, await captureLens(ports, { ...slot, phaseRevision: slot.revision })),
    ),
  'capture-refuter': ({ flags }) =>
    respond(options, 'capture-refuter', parseBinding(flags), async (ports, binding) =>
      toCaptureRefuterWire(
        binding.lineage,
        await captureRefuter(ports, { lineage: binding.lineage, phaseRevision: binding.revision }),
      ),
    ),
  'capture-correction-plan': ({ flags }) =>
    respond(options, 'capture-correction-plan', parsePlan(flags), async (ports, plan) =>
      toCaptureCorrectionPlanWire(
        plan.lineage,
        await captureCorrectionPlan(ports, { ...plan, phaseRevision: plan.revision }),
      ),
    ),
  'capture-validation': ({ flags }) =>
    respond(options, 'capture-validation', parseHash(flags), async (ports, hash) =>
      toCaptureValidationWire(hash.lineage, await captureValidation(ports, { ...hash, phaseRevision: hash.revision })),
    ),
  'capture-unachievable': createUnachievableHandler(options),
});
