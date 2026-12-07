import { abandonLineage } from '#review-abandon/application/abandon-lineage/abandon-lineage.use-case.ts';
import type { AbandonmentStore } from '#review-abandon/application/ports/abandon-ports.port.ts';
import { createAbandonableAuthority } from '#review-abandon/domain/abandonable-authority/abandonable-authority.mock.ts';
import type { AbandonableAuthority } from '#review-abandon/domain/abandonable-authority/abandonable-authority.model.ts';
import type { AbandonmentRecord } from '#review-abandon/domain/abandonment-record/abandonment-record.model.ts';
import { renderAbandonBinding } from '#review-abandon/domain/render-abandon-binding/render-abandon-binding.ts';

const record = createAbandonableAuthority({ status: 'escalated' });
const binding = renderAbandonBinding(record, { reason: 'operator_disposition', actor: 'maintainer' });
const request = {
  lineage: record.state.lineage,
  expectedRevision: record.revision,
  reason: 'operator_disposition',
  actor: 'maintainer',
  maintainerAuthorization: binding,
};
const NOW = new Date('2026-12-07T10:00:00.000Z');

const setup = (outcome: 'stale' | 'missing' | 'runs-callback', current: AbandonableAuthority = record) => {
  const events: Array<string> = [];
  const recorded: Array<AbandonmentRecord> = [];
  const store: AbandonmentStore = {
    discard: async (_lineage, _revision, beforeRemoval) => {
      events.push('discard');
      if (outcome === 'stale') {
        return { kind: 'stale', revision: record.revision };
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
  const terminal = {
    record: async (body: AbandonmentRecord) => {
      events.push('terminal');
      recorded.push(body);
    },
  };
  return { events, recorded, ports: { store, terminal, clock: { now: () => NOW } } };
};

describe('abandonLineage', () => {
  it('publishes the terminal record before the lineage is removed and answers the abandoned envelope', async () => {
    const { ports, events, recorded } = setup('runs-callback');

    const outcome = await abandonLineage(ports, request);

    expect(events).toEqual(['discard', 'terminal', 'removed']);
    expect(recorded).toEqual([
      {
        schema: 'rdd.review-abandoned-record/v1',
        lineage: record.state.lineage,
        reason: 'operator_disposition',
        actor: 'maintainer',
        abandonedAt: '2026-12-07T10:00:00.000Z',
        status: 'escalated',
        targetIdentity: record.state.target.identity,
      },
    ]);
    expect(outcome).toEqual({
      kind: 'abandoned',
      wire: {
        schema: 'rdd.review-abandoned/v1',
        operation: 'review/abandon',
        action: 'abandoned',
        lineage_id: record.state.lineage,
        reason: 'operator_disposition',
        authority: 'discarded',
      },
    });
  });

  it('refuses an invalid request before touching the store', async () => {
    const { ports, events } = setup('runs-callback');

    await expect(abandonLineage(ports, { ...request, actor: '' })).resolves.toEqual({
      kind: 'refused',
      reason: 'request_invalid',
      field: 'actor',
    });
    expect(events).toEqual([]);
  });

  it.each([
    ['a wrong binding', binding.replace('operator_disposition', 'retired_schema')],
    ['a missing authorization', undefined],
  ])('refuses %s with the expected binding and records nothing', async (_name, maintainerAuthorization) => {
    const { ports, events, recorded } = setup('runs-callback');

    await expect(abandonLineage(ports, { ...request, maintainerAuthorization })).resolves.toEqual({
      kind: 'refused',
      reason: 'authorization_mismatch',
      binding,
    });
    expect(events).toEqual(['discard']);
    expect(recorded).toEqual([]);
  });

  it('maps a stale revision and a missing authority to their own refusals', async () => {
    await expect(abandonLineage(setup('stale').ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'revision_stale',
    });
    await expect(abandonLineage(setup('missing').ports, request)).resolves.toEqual({
      kind: 'refused',
      reason: 'authority_absent',
    });
  });
});
