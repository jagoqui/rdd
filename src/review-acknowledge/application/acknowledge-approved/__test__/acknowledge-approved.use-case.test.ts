import { acknowledgeApproved } from '#review-acknowledge/application/acknowledge-approved/acknowledge-approved.use-case.ts';
import type {
  ApprovedAuthorityStore,
  ConsumptionRecorder,
} from '#review-acknowledge/application/ports/acknowledge-ports.port.ts';
import { createApprovedState } from '#review-acknowledge/domain/approved-authority/approved-authority.mock.ts';
import type { ApprovedAuthority } from '#review-acknowledge/domain/approved-authority/approved-authority.model.ts';

const TOKEN = 'c'.repeat(64);
const REVISION = `sha256:${'b'.repeat(64)}`;
const SNAPSHOT = `sha256:${'e'.repeat(64)}`;
const state = createApprovedState({ acknowledgementToken: TOKEN });
const record: ApprovedAuthority = { revision: REVISION, state };
const request = {
  lineage: state.lineage,
  target: state.target.identity,
  expectedRevision: REVISION,
  token: TOKEN,
};

const setup = (outcome: 'stale' | 'missing' | 'runs-callback', current: ApprovedAuthority = record) => {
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
  return { events, ports: { store, consumption } };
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

  it('also records the corrected candidate identity', async () => {
    const corrected = {
      ...record,
      state: { ...state, capture: { correction: { snapshot: SNAPSHOT } } },
    };
    const { ports, events } = setup('runs-callback', corrected);

    await acknowledgeApproved(ports, request);

    expect(events).toEqual(['discard', `record:${state.target.identity}@/repo`, `record:${SNAPSHOT}@/repo`, 'removed']);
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
