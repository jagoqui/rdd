import { matchBy, matchKind } from '#shared/domain/match-kind/match-kind.ts';

type Shape = { readonly kind: 'circle'; readonly radius: number } | { readonly kind: 'square'; readonly side: number };

const describeShape = (shape: Shape): string =>
  matchKind(shape, {
    circle: ({ radius }) => `circle ${radius}`,
    square: ({ side }) => `square ${side}`,
  });

describe('matchKind', () => {
  it('runs the handler of the matching kind with the narrowed member', () => {
    expect(describeShape({ kind: 'circle', radius: 2 })).toBe('circle 2');
    expect(describeShape({ kind: 'square', side: 3 })).toBe('square 3');
  });

  it('returns whatever the handler returns, including promises', async () => {
    await expect(
      matchKind<Shape, Promise<number>>(
        { kind: 'square', side: 4 },
        { circle: async ({ radius }) => radius, square: async ({ side }) => side * side },
      ),
    ).resolves.toBe(16);
  });
});

describe('matchBy', () => {
  it('dispatches on a discriminant other than kind', () => {
    type Step = { readonly status: 'open'; readonly id: number } | { readonly status: 'shut' };
    const label = (step: Step): string =>
      matchBy('status', step, { open: ({ id }) => `open ${id}`, shut: () => 'shut' });
    expect(label({ status: 'open', id: 7 })).toBe('open 7');
    expect(label({ status: 'shut' })).toBe('shut');
  });
});
