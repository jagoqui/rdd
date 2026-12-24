import { acknowledgeApproved } from '#review-acknowledge/application/acknowledge-approved/acknowledge-approved.use-case.ts';
import type {
  ApprovedAuthorityStore,
  ConsumptionRecorder,
  CorrectedCandidateReader,
} from '#review-acknowledge/application/ports/acknowledge-ports.port.ts';
import { createApprovedState } from '#review-acknowledge/domain/approved-authority/approved-authority.mock.ts';
import type { ApprovedAuthority } from '#review-acknowledge/domain/approved-authority/approved-authority.model.ts';

const TOKEN = 'c'.repeat(64);
const REVISION = `sha256:${'b'.repeat(64)}`;
const SNAPSHOT = `sha256:${'e'.repeat(64)}`;
const CURRENT = `sha256:${'f'.repeat(64)}`;
const state = createApprovedState({ acknowledgementToken: TOKEN });
const record: ApprovedAuthority = { revision: REVISION, state };
const request = {
  lineage: state.lineage,
  target: state.target.identity,
  expectedRevision: REVISION,
  token: TOKEN,
};

const setup = (
  outcome: 'stale' | 'missing' | 'runs-callback',
  current: ApprovedAuthority = record,
  currentIdentity: string | undefined = undefined,
) => {
  const events: Array<string> = [];
  const store: ApprovedAuthorityStore = {
    discard: async (_lineage, _revision, beforeRemoval) => {
      events.push('discard');
      if (outcome === 'stale') {
        return { kind: 'stale', revision: REVISION };
      }
      if (outcome === 'missing') {
        return { kind: 'missing' };
      }
      const refusal = await beforeRemoval(current);
      if (refusal !== undefined) {
        return { kind: 'refused', refusal };
      }
      events.push('removed');
      return { kind: 'discarded', record: current };
    },
  };
  const consumption: ConsumptionRecorder = {
    record: async ({ identity, worktree }) => {
      events.push(`record:${identity}@${worktree}`);
    },
  };
  const corrected: CorrectedCandidateReader = {
    currentIdentity: async ({ worktree, baseTree, snapshot }) => {
      events.push(`read:${snapshot}@${worktree}:${baseTree}`);
      return currentIdentity;
    },
  };
  return { events, ports: { store, consumption, corrected } };
};

describe('acknowledgeApproved', () => {
  it('records the consumption before the lineage is removed and answers the burn envelope', async () => {
    const { ports, events } = setup('runs-callback');

    const outcome = await acknowledgeApproved(ports, request);

    expect(events).toEqual(['discard', `record:${state.target.identity}@/repo`, 'removed']);
    expect(outcome).toMatchObject({
      kind: 'acknowledged',
      wire: { action: 'acknowledged', consumed_revision: REVISION, authority: 'burned' },
    });
  });

  it('does not read the worktree for an acknowledgement without a correction', async () => {
    const { ports, events } = setup('runs-callback', record, CURRENT);

    await acknowledgeApproved(ports, request);

    expect(events).toEqual(['discard', `record:${state.target.identity}@/repo`, 'removed']);
  });

  it('refuses an invalid request before touching the store', async () => {
    const { ports, events } = setup('runs-callback');

    await expect(acknowledgeApproved(ports, { ...request, token: 'short' })).resolves.toEqual({
      kind: 'refused',
      reason: 'request_invalid',
      field: 'token',
    });
    expect(events).toEqual([]);
  });

  it.each([
    ['a wrong token', { token: 'd'.repeat(64) }, 'token_mismatch'],
    ['another target', { target: `sha256:${'d'.repeat(64)}` }, 'target_mismatch'],
  ])('refuses %s and leaves nothing recorded or removed', async (_name, override, reason) => {
    const { ports, events } = setup('runs-callback');

    await expect(acknowledgeApproved(ports, { ...request, ...override })).resolves.toEqual({
      kind: 'refused',
      reason,
    });
    expect(events).toEqual(['discard']);
  });

  it('maps a stale revision and a missing authority to their own refusals', async () => {
    await expect(acknowledgeApproved(setup('stale').ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'revision_stale',
    });
    await expect(acknowledgeApproved(setup('missing').ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'authority_absent',
    });
  });
});

const corrected = { ...record, state: { ...state, capture: { correction: { snapshot: SNAPSHOT } } } };

describe('acknowledgeApproved with a correction', () => {
  it('also records the corrected candidate identity', async () => {
    const { ports, events } = setup('runs-callback', corrected);

    await acknowledgeApproved(ports, request);

    expect(events).toEqual([
      'discard',
      `read:${SNAPSHOT}@/repo:${state.target.candidateTree}`,
      `record:${state.target.identity}@/repo`,
      `record:${SNAPSHOT}@/repo`,
      'removed',
    ]);
  });

  it('also records the identity STATUS computes for the corrected worktree, before the lineage is removed', async () => {
    const { ports, events } = setup('runs-callback', corrected, CURRENT);

    await acknowledgeApproved(ports, request);

    expect(events.filter((event) => event.startsWith('record:'))).toEqual([
      `record:${state.target.identity}@/repo`,
      `record:${SNAPSHOT}@/repo`,
      `record:${CURRENT}@/repo`,
    ]);
    expect(events.at(-1)).toBe('removed');
  });

  it('reads the corrected worktree only after the acknowledgement is accepted', async () => {
    const { ports, events } = setup('runs-callback', corrected, CURRENT);

    await acknowledgeApproved(ports, { ...request, token: 'd'.repeat(64) });

    expect(events).toEqual(['discard']);
  });
});

describe('acknowledgeApproved reads the corrected candidate the way the lineage was frozen', () => {
  const withTarget = (target: Partial<ApprovedAuthority['state']['target']>) => ({
    ...corrected,
    state: { ...corrected.state, target: { ...corrected.state.target, ...target } },
  });
  const asked = async (target: Partial<ApprovedAuthority['state']['target']>) => {
    const reads: Array<unknown> = [];
    const { ports } = setup('runs-callback', withTarget(target));
    await acknowledgeApproved(
      {
        ...ports,
        corrected: {
          currentIdentity: async (input) => {
            reads.push(input);
            return undefined;
          },
        },
      },
      request,
    );
    return reads;
  };

  it('names the staged projection for a staged lineage and no overlay base', async () => {
    expect(await asked({ projection: 'staged' })).toEqual([
      { worktree: '/repo', baseTree: state.target.candidateTree, snapshot: SNAPSHOT, projection: 'staged' },
    ]);
  });

  it('names the original base tree for an overlay lineage', async () => {
    expect(await asked({ kind: 'base-workspace-overlay', baseTree: 'base-tree' })).toEqual([
      { worktree: '/repo', baseTree: state.target.candidateTree, snapshot: SNAPSHOT, overlayBase: 'base-tree' },
    ]);
  });

  it('reads an overlay lineage without a recorded base as a plain worktree one', async () => {
    expect(await asked({ kind: 'base-workspace-overlay' })).toEqual([
      { worktree: '/repo', baseTree: state.target.candidateTree, snapshot: SNAPSHOT },
    ]);
  });
});
