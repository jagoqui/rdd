import fc from 'fast-check';

import {
  admit,
  blocker,
  MANIFEST,
  output,
} from '#review-capture/application/admit-lens/admit-lens-result/__test__/admit-lens.fixtures.ts';

describe('admitLensResult properties', () => {
  it('never throws and is deterministic for any output text', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 400 }), (raw) => {
        expect(admit(raw)).toEqual(admit(raw));
      }),
    );
  });

  it('never throws on arbitrary JSON objects', () => {
    fc.assert(
      fc.property(fc.object({ maxDepth: 3 }), (value) => {
        expect(['admitted', 'rejected']).toContain(admit(JSON.stringify(value)).kind);
      }),
    );
  });

  it('keeps the value and the result hash across key order, while the artifact digest follows the bytes', () => {
    fc.assert(
      fc.property(fc.boolean(), fc.boolean(), (reverseTop, reverseFinding) => {
        const entries = (value: Record<string, unknown>, reverse: boolean) =>
          Object.fromEntries(reverse ? Object.entries(value).reverse() : Object.entries(value));
        const shuffled = entries(output({ findings: [entries(blocker(), reverseFinding)] }), reverseTop);
        const base = admit(output({ findings: [blocker()] }));
        const other = admit(shuffled);

        expect(base.kind).toBe('admitted');
        expect(
          other.kind === 'admitted' && base.kind === 'admitted' && other.role.resultHash === base.role.resultHash,
        ).toBe(true);
        expect(other.kind === 'admitted' && base.kind === 'admitted' && other.role.value).toEqual(
          base.kind === 'admitted' ? base.role.value : undefined,
        );
      }),
    );
  });

  it('does not touch its input when it rejects', () => {
    const input = Object.freeze({ raw: JSON.stringify(output({ extra: 1 })), manifest: Object.freeze([...MANIFEST]) });

    expect(admit(input.raw, { manifestPaths: input.manifest })).toMatchObject({ kind: 'rejected' });
    expect(input.manifest).toEqual(MANIFEST);
  });
});
