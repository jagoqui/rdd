import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { newStore, requestFor, sandbox, startOnce } from '#review-state/__test__/review-state-store.harness.ts';
import { computeCapturePhaseRevision } from '#review-state/domain/review-state/compute-capture-phase-revision/compute-capture-phase-revision.ts';

afterAll(() => sandbox.cleanup());

describe('review state store on the real filesystem: transitions and capture progress', () => {
  it('refuses an illegal status transition with a typed error and leaves the record untouched', async () => {
    const { dir, store } = newStore();
    const request = requestFor();
    const created = await startOnce(store, request);
    const approved = await store.replace(request.lineage, created.revision, { ...created.state, status: 'approved' });
    const current = approved.kind === 'replaced' ? approved.record : created;
    const file = join(dir, 'v2', request.lineage, 'review-state.json');
    const before = readFileSync(file, 'utf8');

    await expect(
      store.replace(request.lineage, current.revision, { ...current.state, status: 'reviewing' }),
    ).rejects.toMatchObject({ code: 'review_state_transition_illegal' });
    await expect(
      store.replace(request.lineage, current.revision, { ...current.state, status: 'validating' }),
    ).rejects.toMatchObject({ code: 'review_state_transition_illegal' });

    expect(readFileSync(file, 'utf8')).toBe(before);
    expect(readdirSync(join(dir, 'v2', request.lineage))).toEqual(['review-state.json']);
    await expect(store.read(request.lineage)).resolves.toMatchObject({ revision: current.revision });
  });

  it('replaces the capture progress while the binding is unchanged, and keeps the phase revision stable', async () => {
    const { store } = newStore();
    const request = requestFor();
    const created = await startOnce(store, request);
    const capture = {
      phaseEpoch: 0,
      admittedRoles: [
        {
          role: 'lens' as const,
          lens: 'risk' as const,
          order: 0,
          subjectHash: 'sha256:subject',
          artifactDigest: 'sha256:artifact',
          resultHash: 'sha256:result',
          value: { findings: [] },
        },
      ],
      fixFindingIds: ['f1'],
      correction: { proposedLines: 6 },
      validatorAttempts: ['sha256:attempt'],
      unachievable: [{ lens: 'resilience' as const, order: 1, reason: 'binding_mismatch', detail: 'two slots' }],
    };

    const replaced = await store.replace(request.lineage, created.revision, { ...created.state, capture });

    expect(replaced).toMatchObject({ kind: 'replaced', record: { state: { capture } } });
    const record = replaced.kind === 'replaced' ? replaced.record : created;
    expect(record.revision).not.toBe(created.revision);
    expect(computeCapturePhaseRevision(record.state)).toBe(computeCapturePhaseRevision(created.state));
    await expect(store.read(request.lineage)).resolves.toEqual(record);
    const advanced = { ...record.state, capture: { ...capture, phaseEpoch: 1 } };
    expect(computeCapturePhaseRevision(advanced)).not.toBe(computeCapturePhaseRevision(record.state));
  });

  it('still replaces a record written before the capture field existed, and replays START over progress', async () => {
    const { dir, store } = newStore();
    const request = requestFor();
    const created = await startOnce(store, request);
    const file = join(dir, 'v2', request.lineage, 'review-state.json');

    expect(readFileSync(file, 'utf8')).not.toContain('capture');
    const replaced = await store.replace(request.lineage, created.revision, {
      ...created.state,
      status: 'correction_required',
      capture: { phaseEpoch: 1, admittedRoles: [], fixFindingIds: [], validatorAttempts: [], unachievable: [] },
    });

    expect(replaced).toMatchObject({ kind: 'replaced', record: { state: { status: 'correction_required' } } });
    await expect(store.createOrReplayStart(request)).resolves.toMatchObject({
      kind: 'replayed',
      record: { state: { capture: { phaseEpoch: 1 } } },
    });
  });
});
