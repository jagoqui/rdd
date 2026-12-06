import { buildNextTransition } from '#assessment/domain/assessment-wire/build-next-transition/build-next-transition.ts';

describe('buildNextTransition', () => {
  it('renders the preflight STATUS tokens in the fixed order without a binary name', () => {
    const transition = buildNextTransition({});

    expect(transition.operation).toBe('review.status');
    expect(transition.arguments.map(({ token }) => token)).toEqual([
      '--contract=rdd.review-integration/v2',
      '--next-transition=true',
    ]);
    expect(transition.command).toBe('review.status --contract=rdd.review-integration/v2 --next-transition=true');
  });

  it('adds the agent after the contract and echoes a base ref with committed-only last', () => {
    const transition = buildNextTransition({ agent: 'claude-code', baseRef: 'origin/main' });

    expect(transition.arguments).toEqual([
      { name: 'contract', value: 'rdd.review-integration/v2', token: '--contract=rdd.review-integration/v2' },
      { name: 'agent', value: 'claude-code', token: '--agent=claude-code' },
      { name: 'next-transition', value: 'true', token: '--next-transition=true' },
      { name: 'base-ref', value: 'origin/main', token: '--base-ref=origin/main' },
      { name: 'committed-only', value: 'true', token: '--committed-only=true' },
    ]);
  });

  it('quotes a value that a shell would split in the rendered command only', () => {
    const transition = buildNextTransition({ baseRef: "it's here" });

    expect(transition.arguments.at(-2)).toMatchObject({ value: "it's here", token: "--base-ref=it's here" });
    expect(transition.command).toContain(`'--base-ref=it'\\''s here'`);
  });
});
