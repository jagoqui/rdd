import {
  REFUSAL_DESCRIPTIONS,
  STOP_DESCRIPTIONS,
} from '#review-start/domain/start-result/reason-descriptions.constants.ts';
import type { ReviewedTarget } from '#review-start/domain/start-result/start-record.model.ts';
import type { ExecuteTransitionWire } from '#review-start/domain/start-result/start-result.model.ts';
import { toForecast } from '#review-start/domain/start-result/to-forecast/to-forecast.ts';
import {
  toStatusExecuteWire,
  toStatusRefusedWire,
  toStatusStopWire,
} from '#review-start/domain/start-result/to-status-wire/to-status-wire.ts';

const target: ReviewedTarget = {
  kind: 'current-changes',
  baseTree: 'a'.repeat(40),
  candidateTree: 'b'.repeat(40),
  identity: `sha256:${'c'.repeat(64)}`,
  pathsDigest: `sha256:${'d'.repeat(64)}`,
};
const transition: ExecuteTransitionWire = {
  kind: 'execute',
  reason_code: 'fresh_target_ready',
  operation: 'review.start',
  command: 'review.start',
  arguments: [],
};

describe('toStatusExecuteWire', () => {
  it('answers execute with the transition reason and the target', () => {
    expect(toStatusExecuteWire(target, transition)).toEqual({
      schema: 'rdd.review-status/v1',
      action: 'execute',
      reason_code: 'fresh_target_ready',
      target: { kind: 'current-changes', identity: target.identity },
      forecast: toForecast('execute', 'fresh_target_ready'),
      next_transition: transition,
    });
  });

  it('adds the bound lineage and revision', () => {
    expect(toStatusExecuteWire(target, transition, { lineage: 'review-1', revision: 'sha256:r' })).toMatchObject({
      lineage_id: 'review-1',
      revision: 'sha256:r',
    });
  });
});

describe('toStatusStopWire', () => {
  it('answers a stop with its description and no transition', () => {
    expect(toStatusStopWire('target_already_acknowledged', { target })).toEqual({
      schema: 'rdd.review-status/v1',
      action: 'stop',
      reason_code: 'target_already_acknowledged',
      target: { kind: 'current-changes', identity: target.identity },
      forecast: toForecast('stop', 'target_already_acknowledged'),
      stop: { description: STOP_DESCRIPTIONS.target_already_acknowledged },
    });
  });

  it('carries the lineage, the revision and the mode continuation when given', () => {
    const continuation = { kind: 'setting', key: 'capabilities.rdd.enabled', value: true } as const;

    expect(
      toStatusStopWire('rdd_disabled', {
        lineage: 'review-1',
        revision: 'sha256:r',
        source: 'workspace',
        continuation,
      }),
    ).toMatchObject({
      lineage_id: 'review-1',
      revision: 'sha256:r',
      stop: { source: 'workspace', continuation },
    });
  });

  it('omits the target when the stop has none', () => {
    expect(toStatusStopWire('lineage_unknown', {})).not.toHaveProperty('target');
  });
});

describe('toStatusRefusedWire', () => {
  it('answers a typed refusal with its description', () => {
    expect(toStatusRefusedWire('no_pending_changes')).toEqual({
      schema: 'rdd.review-status/v1',
      action: 'refused',
      reason_code: 'no_pending_changes',
      description: REFUSAL_DESCRIPTIONS.no_pending_changes,
    });
  });
});
