import type { CapturePortsOptions } from '#compose.model.ts';
import { WITHDRAW_FLAG_VALUE } from '#compose-verb-handlers-capture-flags.constants.ts';
import { parseDeclaration, parseSlot } from '#compose-verb-handlers-capture-flags.ts';
import { respond } from '#compose-verb-handlers-capture-respond.ts';
import { declareUnachievable } from '#review-capture/application/capture/declare-unachievable/declare-unachievable.ts';
import { withdrawUnachievable } from '#review-capture/application/capture/withdraw-unachievable/withdraw-unachievable.ts';
import { toDeclareUnachievableWire } from '#review-capture/domain/capture-wire/to-declare-unachievable-wire/to-declare-unachievable-wire.ts';
import { toWithdrawUnachievableWire } from '#review-capture/domain/capture-wire/to-withdraw-unachievable-wire/to-withdraw-unachievable-wire.ts';
import type { VerbHandler } from '#review-command/application/ports/verb-handlers.port.ts';

export const createUnachievableHandler =
  (options: CapturePortsOptions): VerbHandler =>
  ({ flags: { withdraw, ...flags } }) =>
    withdraw === WITHDRAW_FLAG_VALUE
      ? respond(options, 'capture-unachievable', parseSlot(flags), async (ports, slot) =>
          toWithdrawUnachievableWire(
            slot.lineage,
            await withdrawUnachievable(ports, { ...slot, phaseRevision: slot.revision }),
          ),
        )
      : respond(options, 'capture-unachievable', parseDeclaration(flags), async (ports, declaration) =>
          toDeclareUnachievableWire(
            declaration.lineage,
            await declareUnachievable(ports, { ...declaration, phaseRevision: declaration.revision }),
          ),
        );
