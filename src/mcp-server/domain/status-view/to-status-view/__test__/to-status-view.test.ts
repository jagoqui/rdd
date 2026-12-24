import { toStatusView } from '#mcp-server/domain/status-view/to-status-view/to-status-view.ts';

const FORECAST = {
  horizon: 'partial',
  steps: [{ step: 1, kind: 'collect', reason_code: 'lens_result_required', description: 'Collect the risk lens.' }],
};

describe('toStatusView', () => {
  it('projects a collect result to its phase, pending lenses and target kind', () => {
    const view = toStatusView({
      schema: 'rdd.review-status/v1',
      action: 'collect',
      reason_code: 'lens_result_required',
      lineage_id: 'review-secret',
      revision: 'rev-secret',
      target: { kind: 'current-changes', identity: 'refs/heads/secret' },
      forecast: FORECAST,
      inputs: [
        { role: 'lens', lens: 'risk', order: 1, operation: 'capture', command: 'review', arguments: [{ token: 't' }] },
        { role: 'refuter', operation: 'capture', command: 'review', arguments: [] },
      ],
    });

    expect(view).toEqual({
      phase: 'collect',
      reason: 'lens_result_required',
      description: 'Collect the risk lens.',
      horizon: 'partial',
      targetKind: 'current-changes',
      pending: [{ role: 'lens', lens: 'risk', order: 1 }, { role: 'refuter' }],
    });
  });

  it('never carries the lineage, the revision, the target identity or a command', () => {
    const view = toStatusView({
      action: 'execute',
      reason_code: 'start',
      lineage_id: 'review-secret',
      revision: 'rev-secret',
      target: { kind: 'base-diff', identity: 'refs/heads/secret', base_ref: 'main' },
      forecast: FORECAST,
      next_transition: { kind: 'execute', command: 'review', arguments: [{ token: 'tok-secret' }] },
    });

    const wire = JSON.stringify(view);

    for (const secret of ['review-secret', 'rev-secret', 'refs/heads/secret', 'tok-secret', 'main']) {
      expect(wire).not.toContain(secret);
    }
  });
});

describe('toStatusView edge cases', () => {
  it('describes a stop from its own detail and a refusal from its description', () => {
    expect(
      toStatusView({
        action: 'stop',
        reason_code: 'review_disabled',
        forecast: { horizon: 'terminal', steps: [] },
        stop: { description: 'Review is off.' },
      }),
    ).toEqual({
      phase: 'stop',
      reason: 'review_disabled',
      description: 'Review is off.',
      horizon: 'terminal',
      pending: [],
    });
    expect(toStatusView({ action: 'refused', reason_code: 'bad_input', description: 'Refused.' })).toEqual({
      phase: 'refused',
      reason: 'bad_input',
      description: 'Refused.',
      pending: [],
    });
  });

  it('falls back to an empty description and ignores malformed parts', () => {
    expect(
      toStatusView({
        action: 'execute',
        reason_code: 'start',
        forecast: { horizon: 'later', steps: [null] },
        target: 'x',
        inputs: 'x',
      }),
    ).toEqual({ phase: 'execute', reason: 'start', description: '', pending: [] });
    expect(
      toStatusView({
        action: 'collect',
        reason_code: 'lens_result_required',
        forecast: 'x',
        inputs: [null, { lens: 'risk' }, { role: 'lens', order: 'first' }, { role: '' }],
      }),
    ).toEqual({ phase: 'collect', reason: 'lens_result_required', description: '', pending: [{ role: 'lens' }] });
  });

  it('answers nothing for a result that is not a status', () => {
    expect(toStatusView(undefined)).toBeUndefined();
    expect(toStatusView([])).toBeUndefined();
    expect(toStatusView({ action: 'unknown', reason_code: 'x' })).toBeUndefined();
    expect(toStatusView({ action: 'stop' })).toBeUndefined();
    expect(toStatusView({ action: 'stop', reason_code: '' })).toBeUndefined();
  });
});
