import {
  admit,
  MANIFEST,
  output,
  rejection,
  SUBJECT,
} from '#review-capture/application/admit-lens/admit-lens-result/__test__/admit-lens.fixtures.ts';
import { DIFF_CAP_BYTES } from '#review-capture/domain/context-limits/context-limits.constants.ts';

const BOUND_LENS = {
  lineage: 'l',
  revision: 'r',
  subjectHash: SUBJECT,
  role: 'lens' as const,
  lens: 'reliability',
  order: 0,
};

const withoutOrder = ({ order: _order, ...binding }: typeof BOUND_LENS) => binding;

describe('admitLensResult typed rejections', () => {
  it.each([
    ['a partial inspection', ['internal/a.go'], 'coverage', 'missing_frozen_manifest_paths:2'],
    ['a foreign inspected path', [...MANIFEST, 'outside/private.go'], 'out_of_scope', 'foreign_inspection_paths:1'],
    ['a duplicate inspected path', [...MANIFEST, 'internal/a.go'], 'out_of_scope', 'inspection_paths_not_canonical'],
  ])('rejects %s without naming paths', (_name, paths, reason, detail) => {
    const decision = admit(output({ inspection: { status: 'completed', paths } }));

    expect(rejection(decision)).toEqual({ reason, detail });
  });

  it.each(['incomplete', 'ambiguous', 'out_of_scope', 'binding_mismatch'] as const)(
    'maps the inspection status %s to the same typed rejection whatever the evidence says',
    (status) => {
      const decision = admit(
        output({ inspection: { status, paths: [], reason: 'timed out' }, evidence: ['the review went fine'] }),
      );

      expect(decision).toMatchObject({ kind: 'rejected', reason: status });
    },
  );

  it('does not read the findings of a result that is not completed', () => {
    const decision = admit({
      inspection: { status: 'incomplete', paths: [], reason: 'x' },
      findings: 'garbage',
      evidence: 4,
    });

    expect(decision).toMatchObject({ kind: 'rejected', reason: 'incomplete' });
  });

  it('rejects output over the diff cap as oversized', () => {
    expect(admit('x'.repeat(DIFF_CAP_BYTES + 1))).toMatchObject({ kind: 'rejected', reason: 'oversized' });
  });

  it.each([
    ['a refuter binding', { ...BOUND_LENS, role: 'refuter' as const }],
    ['a binding without an order', withoutOrder(BOUND_LENS)],
  ])('rejects %s as a binding mismatch', (_name, binding) => {
    const decision = admit(output(), { binding });

    expect(decision).toMatchObject({ kind: 'rejected', reason: 'binding_mismatch' });
  });
});
