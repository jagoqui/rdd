import type { StartArgument } from '#review-start/domain/start-arguments/start-arguments.model.ts';
import { STATUS_SCHEMA_ID } from '#review-start/domain/start-result/start-result.constants.ts';
import type { StatusUntrackedCollectWire } from '#review-start/domain/start-result/start-result.model.ts';
import { toForecast } from '#review-start/domain/start-result/to-forecast/to-forecast.ts';
import { buildTransition } from '#shared/domain/transition/build-transition/build-transition.ts';
import type { UntrackedInventoryView } from '#shared/domain/untracked-declaration/untracked-declaration.model.ts';

const REASON = 'intended_untracked_selection_required';

// The caller answers by running `command` again with `--untracked-scope=exclude`, or with `--untracked-scope=select`
// and one `--intended-untracked=<path>` for each path it picks from `eligible_paths`.
export const toUntrackedCollectWire = (
  { inventory, digest }: UntrackedInventoryView,
  statusArguments: ReadonlyArray<StartArgument>,
): StatusUntrackedCollectWire => ({
  schema: STATUS_SCHEMA_ID,
  action: 'collect',
  reason_code: REASON,
  forecast: toForecast('collect', REASON),
  inputs: [
    {
      role: 'untracked_selection',
      ...buildTransition('review.status', [
        ...statusArguments,
        { name: 'expected-untracked-inventory', value: digest },
      ]),
      expected_untracked_inventory: digest,
      eligible_paths: inventory,
    },
  ],
});
