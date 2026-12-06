import {
  REFUSAL_DESCRIPTIONS,
  STOP_DESCRIPTIONS,
} from '#review-start/domain/start-result/reason-descriptions.constants.ts';
import type { StartRecord } from '#review-start/domain/start-result/start-record.model.ts';
import {
  toDeclinedWire,
  toStartedWire,
  toStartRefusedWire,
  toStartStopWire,
} from '#review-start/domain/start-result/to-start-wire/to-start-wire.ts';

const IDENTITY = `sha256:${'c'.repeat(64)}`;
const REVISION = `sha256:${'e'.repeat(64)}`;
const record = (state: Partial<StartRecord['state']> = {}): StartRecord => ({
  revision: REVISION,
  state: {
    lineage: 'review-0123456789abcdef',
    status: 'reviewing',
    worktree: '/repo',
    target: {
      kind: 'current-changes',
      baseTree: 'a'.repeat(40),
      candidateTree: 'b'.repeat(40),
      identity: IDENTITY,
      pathsDigest: `sha256:${'d'.repeat(64)}`,
    },
    tier: 'medium',
    lenses: ['reliability'],
    correctionBudget: 3,
    changedLines: 6,
    consentChannel: 'relay',
    ...state,
  },
});
const counts = { changedPaths: 2, reasons: [{ code: 'executable_change', path: 'src/a.ts' }] };

describe('toStartedWire for a reviewing record', () => {
  it('maps the frozen record and offers the bound status transition', () => {
    const wire = toStartedWire({ action: 'created', record: record(), ...counts });

    expect(wire).toMatchObject({
      schema: 'rdd.review-integration.start/v4',
      contract: 'rdd.review-integration/v2',
      operation: 'review.start',
      action: 'created',
      lenses_required: true,
      lineage_id: 'review-0123456789abcdef',
      revision: REVISION,
      state: 'reviewing',
      risk_level: 'medium',
      selected_lenses: ['review-reliability'],
      target: { kind: 'current-changes', identity: IDENTITY, base_tree: 'a'.repeat(40) },
      changed_files: 2,
      changed_lines: 6,
      correction_budget: 3,
      risk_reasons: counts.reasons,
      consent_channel: 'relay',
      next_transition: { reason_code: 'review_status_required', operation: 'review.status' },
    });
    expect(wire).not.toHaveProperty('acknowledgement');
  });

  it('binds the target evidence and echoes the agent in the status transition', () => {
    const wire = toStartedWire({ action: 'replayed', record: record({ agent: 'claude-code' }), ...counts });

    expect(wire.next_transition?.arguments.map(({ token }) => token)).toEqual([
      '--contract=rdd.review-integration/v2',
      '--agent=claude-code',
      '--next-transition=true',
      '--lineage=review-0123456789abcdef',
      `--revision=${REVISION}`,
      `--target-evidence=v1:current-changes:${'a'.repeat(40)}:${'b'.repeat(40)}:sha256:${'d'.repeat(64)}`,
    ]);
  });

  it('reports the lens reason and the escalation without the reason text', () => {
    const wire = toStartedWire({
      action: 'created',
      record: record({
        tier: 'high',
        lensesReason: 'touches auth',
        escalation: { item: 2, id: 'security', reason: 'guard' },
        target: { ...record().state.target, kind: 'base-diff', baseRef: 'main' },
      }),
      ...counts,
    });

    expect(wire).toMatchObject({
      lenses_reason: 'touches auth',
      escalation: { item: 2, id: 'security' },
      target: { kind: 'base-diff', base_ref: 'main' },
    });
  });
});

describe('toStartedWire for an approved record', () => {
  const approved = record({ status: 'approved', tier: 'passive', lenses: [], acknowledgementToken: 'f'.repeat(64) });

  it('closes with the acknowledgement command and no status transition', () => {
    const wire = toStartedWire({ action: 'closed', record: approved, ...counts });

    expect(wire).toMatchObject({
      action: 'closed',
      state: 'approved',
      lenses_required: false,
      selected_lenses: [],
      acknowledgement: { operation: 'review.acknowledge-approved' },
    });
    expect(wire.acknowledgement?.arguments.at(-1)).toEqual({
      name: 'token',
      value: 'f'.repeat(64),
      token: `--token=${'f'.repeat(64)}`,
    });
    expect(wire).not.toHaveProperty('next_transition');
  });

  it('offers no acknowledgement when the record carries no token', () => {
    const { acknowledgementToken: _token, ...state } = approved.state;

    expect(toStartedWire({ action: 'closed', record: { ...approved, state }, ...counts })).not.toHaveProperty(
      'acknowledgement',
    );
  });
});

describe('the other START answers', () => {
  it('declines with the counts and no lineage', () => {
    expect(toDeclinedWire({ risk: 'high', changedPaths: 4, changedLines: 9 })).toEqual({
      schema: 'rdd.review-integration.start/v4',
      contract: 'rdd.review-integration/v2',
      operation: 'review.start',
      action: 'declined',
      risk_level: 'high',
      changed_files: 4,
      changed_lines: 9,
    });
  });

  it('stops with the existing lineage of an occupied target', () => {
    expect(toStartStopWire('transaction_already_bound', { lineage: 'review-1' })).toEqual({
      schema: 'rdd.review-integration.start/v4',
      contract: 'rdd.review-integration/v2',
      operation: 'review.start',
      action: 'stop',
      reason_code: 'transaction_already_bound',
      lineage_id: 'review-1',
      stop: { description: STOP_DESCRIPTIONS.transaction_already_bound },
    });
  });

  it('never echoes a lineage id that the schema would reject', () => {
    expect(toStartStopWire('lineage_unknown', { lineage: '../../etc/passwd' })).not.toHaveProperty('lineage_id');
  });

  it('echoes the target and the revision of a stop that has them', () => {
    expect(
      toStartStopWire('target_already_acknowledged', { target: record().state.target, revision: REVISION }),
    ).toMatchObject({ target: { identity: IDENTITY }, revision: REVISION });
  });

  it('refuses with a typed code and its description', () => {
    expect(toStartRefusedWire('lens_unknown')).toEqual({
      schema: 'rdd.review-integration.start/v4',
      contract: 'rdd.review-integration/v2',
      operation: 'review.start',
      action: 'refused',
      reason_code: 'lens_unknown',
      description: REFUSAL_DESCRIPTIONS.lens_unknown,
    });
  });
});
