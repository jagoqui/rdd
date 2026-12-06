import {
  createRecord,
  createReviewStartPortsMock,
  LINEAGE,
  REVISION,
} from '#review-start/application/__test__/review-start-ports.harness.ts';
import { boundStatus } from '#review-start/application/bound-status/bound-status.use-case.ts';
import { routeBoundState } from '#review-start/application/route-bound-state/route-bound-state.ts';
import { toStatusExecuteWire } from '#review-start/domain/start-result/to-status-wire/to-status-wire.ts';
import { formatTargetEvidence } from '#review-start/domain/target-evidence/format-target-evidence/format-target-evidence.ts';

vi.mock('#review-start/application/route-bound-state/route-bound-state.ts');

const routed = toStatusExecuteWire(
  createRecord().state.target,
  {
    kind: 'execute',
    reason_code: 'approved_acknowledgement_required',
    operation: 'review.acknowledge-approved',
    command: 'review.acknowledge-approved',
    arguments: [],
  },
  { lineage: LINEAGE, revision: REVISION },
);
const evidence = formatTargetEvidence(createRecord().state.target);

describe('boundStatus', () => {
  beforeEach(() => {
    vi.mocked(routeBoundState).mockReturnValue(routed);
  });

  it('routes the record read by lineage when nothing else is bound', async () => {
    const ports = createReviewStartPortsMock();

    await expect(boundStatus(ports, { lineage: LINEAGE })).resolves.toBe(routed);
    expect(ports.records.read).toHaveBeenCalledWith(LINEAGE);
    expect(ports.mode.authorize).toHaveBeenCalledWith('read');
    expect(routeBoundState).toHaveBeenCalledWith(createRecord());
  });

  it('routes when the revision and the target evidence match the record', async () => {
    await expect(
      boundStatus(createReviewStartPortsMock(), { lineage: LINEAGE, revision: REVISION, target: evidence }),
    ).resolves.toBe(routed);
  });

  it('stops on a stale revision and reports the current one', async () => {
    await expect(
      boundStatus(createReviewStartPortsMock(), { lineage: LINEAGE, revision: `sha256:${'0'.repeat(64)}` }),
    ).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'revision_stale',
      lineage_id: LINEAGE,
      revision: REVISION,
    });
  });

  it('stops when the target evidence belongs to another target', async () => {
    const other = formatTargetEvidence({ ...createRecord().state.target, candidateTree: 'f'.repeat(40) });

    await expect(boundStatus(createReviewStartPortsMock(), { lineage: LINEAGE, target: other })).resolves.toMatchObject(
      {
        action: 'stop',
        reason_code: 'target_mismatch',
        lineage_id: LINEAGE,
        revision: REVISION,
      },
    );
  });

  it('refuses a malformed target evidence', async () => {
    await expect(
      boundStatus(createReviewStartPortsMock(), { lineage: LINEAGE, target: 'junk' }),
    ).resolves.toMatchObject({
      action: 'refused',
      reason_code: 'target_evidence_invalid',
    });
  });

  it('stops with the mode continuation when the read gate refuses', async () => {
    const ports = createReviewStartPortsMock();
    ports.mode.authorize.mockResolvedValue({
      allowed: false,
      source: 'clone',
      continuation: { kind: 'command', command: ['mode', 'enable', '--scope', 'clone'] },
    });

    await expect(boundStatus(ports, { lineage: LINEAGE })).resolves.toMatchObject({
      reason_code: 'rdd_disabled',
      stop: { source: 'clone' },
    });
    expect(ports.records.read).not.toHaveBeenCalled();
  });
});

describe('boundStatus with a lineage that has no record', () => {
  it('stops on an unknown lineage', async () => {
    const ports = createReviewStartPortsMock();
    ports.records.read.mockResolvedValue(undefined);

    await expect(boundStatus(ports, { lineage: 'review-unknown' })).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'lineage_unknown',
      lineage_id: 'review-unknown',
    });
    expect(routeBoundState).not.toHaveBeenCalled();
  });

  it('stops on a malformed lineage without echoing it', async () => {
    const ports = createReviewStartPortsMock();
    ports.records.read.mockResolvedValue(undefined);

    const wire = await boundStatus(ports, { lineage: '../../etc/passwd' });

    expect(wire).toMatchObject({ action: 'stop', reason_code: 'lineage_unknown' });
    expect(wire).not.toHaveProperty('lineage_id');
  });
});
