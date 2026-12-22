import { buildCollectTransition } from '#review-start/domain/start-result/collect-transition/build-collect-transition.ts';
import type { ReviewedTarget } from '#review-start/domain/start-result/start-record.model.ts';
import { toForecast } from '#review-start/domain/start-result/to-forecast/to-forecast.ts';
import { toTargetWire } from '#review-start/domain/start-result/to-target-wire/to-target-wire.ts';

vi.mock('#review-start/domain/start-result/to-target-wire/to-target-wire.ts');

const REVISION = `sha256:${'a'.repeat(64)}`;
const target: ReviewedTarget = {
  kind: 'current-changes',
  baseTree: 'a'.repeat(40),
  candidateTree: 'b'.repeat(40),
  identity: `sha256:${'c'.repeat(64)}`,
  pathsDigest: `sha256:${'d'.repeat(64)}`,
};
const binding = { target, lineage: 'review-0123456789abcdef', revision: REVISION };

describe('buildCollectTransition', () => {
  beforeEach(() => {
    vi.mocked(toTargetWire).mockReturnValue({ kind: 'current-changes', identity: target.identity });
  });

  it('answers a collect with the bound lineage, revision and target and one command per input', () => {
    const wire = buildCollectTransition('reviewer_results_required', binding, [
      {
        role: 'lens',
        lens: 'risk',
        order: 0,
        operation: 'review.capture-result',
        arguments: [
          { name: 'lineage', value: 'review-0123456789abcdef' },
          { name: 'subject-hash', value: 'sha256:s' },
        ],
      },
    ]);

    expect(toTargetWire).toHaveBeenCalledWith(target);
    expect(wire).toEqual({
      schema: 'rdd.review-status/v1',
      action: 'collect',
      reason_code: 'reviewer_results_required',
      lineage_id: 'review-0123456789abcdef',
      revision: REVISION,
      target: { kind: 'current-changes', identity: target.identity },
      forecast: toForecast('collect', 'reviewer_results_required'),
      inputs: [
        {
          role: 'lens',
          lens: 'risk',
          order: 0,
          operation: 'review.capture-result',
          command: 'review.capture-result --lineage=review-0123456789abcdef --subject-hash=sha256:s',
          arguments: [
            { name: 'lineage', value: 'review-0123456789abcdef', token: '--lineage=review-0123456789abcdef' },
            { name: 'subject-hash', value: 'sha256:s', token: '--subject-hash=sha256:s' },
          ],
        },
      ],
    });
  });

  it('omits the lens and the order of an input that has none, and keeps the input order', () => {
    const wire = buildCollectTransition('provider_refuter_required', binding, [
      { role: 'refuter', operation: 'review.capture-refuter', arguments: [] },
      { role: 'correction_plan', operation: 'review.capture-correction-plan', arguments: [] },
    ]);

    expect(wire.inputs.map(({ role }) => role)).toEqual(['refuter', 'correction_plan']);
    expect(wire.inputs[0]).toEqual({
      role: 'refuter',
      operation: 'review.capture-refuter',
      command: 'review.capture-refuter',
      arguments: [],
    });
  });

  it('quotes a value the shell would split and never adds a binary name or a cwd', () => {
    const [input] = buildCollectTransition('correction_plan_required', binding, [
      {
        role: 'correction_plan',
        operation: 'review.capture-correction-plan',
        arguments: [{ name: 'reason', value: "it's here" }],
      },
    ]).inputs;

    expect(input?.command).toBe("review.capture-correction-plan '--reason=it'\\''s here'");
    expect(input?.command).not.toContain('--cwd');
  });
});
