import type { AllowedTable } from '#__test__/contract-allowed-differences.model.ts';
import type { EmittedWires } from '#__test__/contract-emitted-wires.model.ts';

export interface Surface {
  readonly name: string;
  readonly fixtures: ReadonlyArray<string>;
  readonly table: AllowedTable;
  readonly opaque: ReadonlyArray<string>;
  readonly emitted: (wires: EmittedWires) => unknown;
}
