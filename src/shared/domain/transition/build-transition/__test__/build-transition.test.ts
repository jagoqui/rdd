import { buildTransition } from '#shared/domain/transition/build-transition/build-transition.ts';

describe('buildTransition', () => {
  it('renders each argument as a --name=value token and the command without a binary name', () => {
    expect(buildTransition('review.start', [{ name: 'consent', value: 'granted' }])).toEqual({
      operation: 'review.start',
      command: 'review.start --consent=granted',
      arguments: [{ name: 'consent', value: 'granted', token: '--consent=granted' }],
    });
  });

  it('keeps the order of the arguments and renders an operation with none', () => {
    const transition = buildTransition('review.status', [
      { name: 'b', value: '1' },
      { name: 'a', value: '2' },
    ]);

    expect(transition.arguments.map(({ token }) => token)).toEqual(['--b=1', '--a=2']);
    expect(buildTransition('review.status', []).command).toBe('review.status');
  });

  it('quotes in the rendered command only what a shell would split, never in the token', () => {
    const transition = buildTransition('review.start', [{ name: 'base-ref', value: "it's here" }]);

    expect(transition.arguments[0]?.token).toBe("--base-ref=it's here");
    expect(transition.command).toBe(`review.start '--base-ref=it'\\''s here'`);
  });
});
