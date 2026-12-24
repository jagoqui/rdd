import { COLLECT_REASON_CODES } from '#review-start/domain/start-result/collect-transition/collect-transition.constants.ts';
import {
  COLLECT_DESCRIPTIONS,
  EXECUTE_DESCRIPTIONS,
  STOP_DESCRIPTIONS,
} from '#review-start/domain/start-result/reason-descriptions.constants.ts';
import { EXECUTE_REASON_CODES, STOP_REASON_CODES } from '#review-start/domain/start-result/start-result.constants.ts';
import { toForecast } from '#review-start/domain/start-result/to-forecast/to-forecast.ts';

describe('toForecast', () => {
  it('describes an execute head as one partial step', () => {
    expect(toForecast('execute', 'fresh_target_ready')).toEqual({
      horizon: 'partial',
      steps: [
        {
          step: 1,
          kind: 'execute',
          reason_code: 'fresh_target_ready',
          description: EXECUTE_DESCRIPTIONS.fresh_target_ready,
        },
      ],
    });
  });

  it('describes a collect head as one partial step', () => {
    expect(toForecast('collect', 'reviewer_results_required')).toEqual({
      horizon: 'partial',
      steps: [
        {
          step: 1,
          kind: 'collect',
          reason_code: 'reviewer_results_required',
          description: COLLECT_DESCRIPTIONS.reviewer_results_required,
        },
      ],
    });
  });

  it('describes a stop head as one terminal step', () => {
    expect(toForecast('stop', 'rdd_disabled')).toEqual({
      horizon: 'terminal',
      steps: [{ step: 1, kind: 'stop', reason_code: 'rdd_disabled', description: STOP_DESCRIPTIONS.rdd_disabled }],
    });
  });

  it.each(EXECUTE_REASON_CODES)('has a description for the execute reason %s', (code) => {
    expect(EXECUTE_DESCRIPTIONS[code].length).toBeGreaterThan(0);
  });

  it.each(COLLECT_REASON_CODES)('has a description for the collect reason %s', (code) => {
    expect(COLLECT_DESCRIPTIONS[code].length).toBeGreaterThan(0);
  });

  it.each(STOP_REASON_CODES)('has a description for the stop reason %s', (code) => {
    expect(STOP_DESCRIPTIONS[code].length).toBeGreaterThan(0);
  });
});
