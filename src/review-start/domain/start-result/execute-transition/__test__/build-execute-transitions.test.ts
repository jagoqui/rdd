import {
  acknowledgementCommand,
  acknowledgementTransition,
  freshStartTransition,
  reviewStatusTransition,
} from '#review-start/domain/start-result/execute-transition/build-execute-transitions.ts';

const REVISION = `sha256:${'a'.repeat(64)}`;
const IDENTITY = `sha256:${'b'.repeat(64)}`;
const TOKEN = 'c'.repeat(64);

describe('freshStartTransition', () => {
  it('wraps the START arguments as the fresh target transition', () => {
    const transition = freshStartTransition([
      { name: 'contract', value: 'rdd.review-integration/v2' },
      { name: 'target-evidence', value: 'v1:x' },
    ]);

    expect(transition).toEqual({
      kind: 'execute',
      reason_code: 'fresh_target_ready',
      operation: 'review.start',
      command: 'review.start --contract=rdd.review-integration/v2 --target-evidence=v1:x',
      arguments: [
        { name: 'contract', value: 'rdd.review-integration/v2', token: '--contract=rdd.review-integration/v2' },
        { name: 'target-evidence', value: 'v1:x', token: '--target-evidence=v1:x' },
      ],
    });
  });
});

describe('reviewStatusTransition', () => {
  const binding = { lineage: 'review-0123456789abcdef', revision: REVISION, targetEvidence: 'v1:x' };

  it('binds the lineage, the revision and the target evidence in order', () => {
    const transition = reviewStatusTransition(binding);

    expect(transition).toMatchObject({
      kind: 'execute',
      reason_code: 'review_status_required',
      operation: 'review.status',
    });
    expect(transition.arguments.map(({ token }) => token)).toEqual([
      '--contract=rdd.review-integration/v2',
      '--next-transition=true',
      '--lineage=review-0123456789abcdef',
      `--revision=${REVISION}`,
      '--target-evidence=v1:x',
    ]);
  });

  it('echoes the agent right after the contract', () => {
    const transition = reviewStatusTransition({ ...binding, agent: 'claude-code' });

    expect(transition.arguments.map(({ name }) => name)).toEqual([
      'contract',
      'agent',
      'next-transition',
      'lineage',
      'revision',
      'target-evidence',
    ]);
  });
});

describe('acknowledgement transitions', () => {
  const binding = { lineage: 'review-0123456789abcdef', targetIdentity: IDENTITY, revision: REVISION, token: TOKEN };

  it('builds the acknowledgement command with the exact binding and token', () => {
    const command = acknowledgementCommand(binding);

    expect(command.operation).toBe('review.acknowledge-approved');
    expect(command.arguments.map(({ token }) => token)).toEqual([
      '--lineage=review-0123456789abcdef',
      `--target=${IDENTITY}`,
      `--expected-revision=${REVISION}`,
      `--token=${TOKEN}`,
    ]);
  });

  it('offers the same command as an execute transition for an approved authority', () => {
    expect(acknowledgementTransition(binding)).toEqual({
      kind: 'execute',
      reason_code: 'approved_acknowledgement_required',
      ...acknowledgementCommand(binding),
    });
  });
});
