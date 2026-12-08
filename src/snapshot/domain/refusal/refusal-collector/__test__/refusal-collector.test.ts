import { createRefusalCollector } from '#snapshot/domain/refusal/refusal-collector/refusal-collector.ts';

describe('createRefusalCollector', () => {
  it('does nothing when no refusal was collected', () => {
    expect(() => createRefusalCollector().throwFirst()).not.toThrow();
  });

  it('throws the first refused feature with its paths in byte order', () => {
    const refusals = createRefusalCollector();
    refusals.refuse('ident', 'z.txt');
    refusals.refuse('filter', 'f');
    refusals.refuse('ident', 'ñ.txt');
    refusals.refuse('ident', 'a.txt');

    expect(() => refusals.throwFirst()).toThrow(
      expect.objectContaining({ feature: 'ident', paths: ['a.txt', 'z.txt', 'ñ.txt'] }),
    );
  });
});
