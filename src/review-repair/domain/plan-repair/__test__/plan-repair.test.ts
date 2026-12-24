import { inventoryRevision, planRepair, sha256Identity } from '#review-repair/domain/plan-repair/plan-repair.ts';
import type {
  InventoryRecord,
  RepairableState,
} from '#review-repair/domain/repairable-state/repairable-state.model.ts';

const REVISION = `sha256:${'a'.repeat(64)}`;
const OTHER = `sha256:${'b'.repeat(64)}`;
const validator = (outcome: string, order = 3) => ({
  role: 'validator',
  order,
  subjectHash: 'subject',
  artifactDigest: 'artifact',
  resultHash: `result-${String(order)}`,
  value: { outcome },
});
const stateOf = (override: Partial<RepairableState> = {}): RepairableState => ({
  lineage: 'l-1',
  status: 'escalated',
  worktree: '/repo',
  capture: { admittedRoles: [validator('failed')], correction: { snapshot: 'snap' } },
  ...override,
});
const record = (lineage: string, revision: string, state: RepairableState): InventoryRecord => ({
  lineage,
  revision,
  state,
});

describe('planRepair', () => {
  it('plans an escalated lineage whose targeted validator rejected a consumed correction', () => {
    const judgement = planRepair('/repo', [record('l-1', REVISION, stateOf())], 'l-1');

    expect(judgement).toMatchObject({
      kind: 'planned',
      plan: {
        repository: '/repo',
        lineage: 'l-1',
        expectedRevision: REVISION,
        verdict: { order: 3, subjectHash: 'subject', artifactDigest: 'artifact', resultHash: 'result-3' },
      },
    });
    expect(judgement.kind === 'planned' && judgement.plan.digest).toMatch(/^sha256:[0-9a-f]{64}$/u);
  });

  it('answers authority_absent for a lineage the inventory does not hold', () => {
    expect(planRepair('/repo', [record('l-2', REVISION, stateOf())], 'l-1')).toEqual({
      kind: 'refused',
      reason: 'authority_absent',
    });
  });

  it.each([
    ['a status other than escalated', stateOf({ status: 'correction_required' })],
    ['no capture', { lineage: 'l-1', status: 'escalated', worktree: '/repo' }],
    ['a correction never consumed', stateOf({ capture: { admittedRoles: [validator('failed')], correction: {} } })],
    ['no correction at all', stateOf({ capture: { admittedRoles: [validator('failed')] } })],
    [
      'no validator verdict (escalated over budget)',
      stateOf({ capture: { admittedRoles: [], correction: { snapshot: 's' } } }),
    ],
    [
      'a validator that passed',
      stateOf({ capture: { admittedRoles: [validator('passed')], correction: { snapshot: 's' } } }),
    ],
    [
      'a last validator that passed after a failed one',
      stateOf({
        capture: { admittedRoles: [validator('failed', 1), validator('passed', 2)], correction: { snapshot: 's' } },
      }),
    ],
  ])('refuses a lineage with %s', (_name, state) => {
    expect(planRepair('/repo', [record('l-1', REVISION, state)], 'l-1')).toEqual({
      kind: 'refused',
      reason: 'lineage_not_repairable',
    });
  });

  it('judges by the last validator verdict', () => {
    const state = stateOf({
      capture: { admittedRoles: [validator('passed', 1), validator('failed', 2)], correction: { snapshot: 's' } },
    });

    expect(planRepair('/repo', [record('l-1', REVISION, state)], 'l-1')).toMatchObject({
      kind: 'planned',
      plan: { verdict: { order: 2 } },
    });
  });

  it('binds the digest to the repository, the lineage revision and the whole inventory', () => {
    const first = record('l-1', REVISION, stateOf());
    const second = record('l-2', REVISION, stateOf({ lineage: 'l-2' }));
    const base = [first, second];
    const digestOf = (records: ReadonlyArray<InventoryRecord>, repository = '/repo') => {
      const judgement = planRepair(repository, records, 'l-1');
      return judgement.kind === 'planned' ? judgement.plan.digest : undefined;
    };

    expect(digestOf(base)).toBe(digestOf([...base].toReversed()));
    expect(digestOf(base)).not.toBe(digestOf(base, '/elsewhere'));
    expect(digestOf(base)).not.toBe(digestOf([first, record('l-2', OTHER, stateOf())]));
    expect(digestOf(base)).not.toBe(digestOf([record('l-1', OTHER, stateOf()), second]));
  });
});

describe('inventoryRevision', () => {
  it('does not depend on the order of the records and changes with any revision', () => {
    const one = record('l-1', REVISION, stateOf());
    const two = record('l-2', OTHER, stateOf({ lineage: 'l-2' }));

    expect(inventoryRevision([one, two])).toBe(inventoryRevision([two, one]));
    expect(inventoryRevision([one, two])).not.toBe(inventoryRevision([one, record('l-2', REVISION, two.state)]));
    expect(inventoryRevision([])).toMatch(/^sha256:[0-9a-f]{64}$/u);
  });
});

describe('sha256Identity', () => {
  it('prefixes the hex digest with the algorithm', () => {
    expect(sha256Identity('')).toBe('sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  });
});
