import capabilitiesTable from '#__test__/contract-allowed-differences-capabilities.json' with { type: 'json' };
import consentTable from '#__test__/contract-allowed-differences-consent.json' with { type: 'json' };
import dryRunTable from '#__test__/contract-allowed-differences-dry-run.json' with { type: 'json' };
import startTable from '#__test__/contract-allowed-differences-start.json' with { type: 'json' };
import statusTable from '#__test__/contract-allowed-differences-status.json' with { type: 'json' };
import { emittedWires } from '#__test__/contract-emitted-wires.fixture.ts';
import { differencesBetween } from '#__test__/contract-shape-diff.ts';
import type { Surface } from '#__test__/contract-surfaces.model.ts';
import { toCaptureResultDryRunWire } from '#review-capture/domain/capture-wire/to-capture-result-dry-run-wire/to-capture-result-dry-run-wire.ts';

const DRY_RUN_SUBJECT_HASH = `sha256:${'1'.repeat(64)}`;

export const SURFACES: ReadonlyArray<Surface> = [
  {
    name: 'capabilities',
    fixtures: ['capabilities', 'capabilities-v2.1', 'capabilities-v2.2', 'capabilities-v2.3'],
    table: capabilitiesTable,
    opaque: ['package.version', 'build.id'],
    emitted: ({ capabilities }) => capabilities,
  },
  {
    name: 'status',
    fixtures: ['status', 'status-v5'],
    table: statusTable,
    opaque: [],
    emitted: ({ status }) => status,
  },
  {
    name: 'start',
    fixtures: ['start', 'start-v4'],
    table: startTable,
    opaque: ['lineage_id'],
    emitted: ({ start }) => start,
  },
  {
    name: 'consent',
    fixtures: ['consent', 'consent-v3'],
    table: consentTable,
    opaque: [],
    emitted: ({ consent }) => consent,
  },
  {
    name: 'capture-result-dry-run',
    fixtures: ['capture-result-dry-run'],
    table: dryRunTable,
    opaque: ['lineage_id'],
    emitted: () =>
      toCaptureResultDryRunWire({
        lineage: 'review-example',
        lens: 'reliability',
        order: 0,
        subjectHash: DRY_RUN_SUBJECT_HASH,
      }),
  },
];

export const surfaceNamed = (name: string): Surface => {
  const surface = SURFACES.find((candidate) => candidate.name === name);
  if (surface === undefined) {
    throw new TypeError(`no surface named ${name}`);
  }
  return surface;
};

export const observedDifferences = async (surface: Surface, fixture: unknown): Promise<Array<string>> =>
  differencesBetween(fixture, surface.emitted(await emittedWires()), { opaque: surface.opaque });
