import { resolveLensBinding } from '#review-capture/domain/role-binding/resolve-lens-binding/resolve-lens-binding.ts';
import type { RoleBinding } from '#review-capture/domain/role-binding/role-binding.model.ts';

const binding = (overrides: Partial<RoleBinding> = {}): RoleBinding => ({
  lineage: 'review-0123456789abcdef',
  revision: `sha256:${'1'.repeat(64)}`,
  subjectHash: `sha256:${'2'.repeat(64)}`,
  role: 'lens',
  lens: 'reliability',
  order: 1,
  ...overrides,
});

describe('resolveLensBinding', () => {
  it.each(['risk', 'resilience', 'readability', 'reliability'] as const)('binds the %s lens slot', (lens) => {
    expect(resolveLensBinding(binding({ lens, order: 0 }))).toEqual({ kind: 'bound', lens, order: 0 });
  });

  it.each([
    ['a refuter binding', binding({ role: 'refuter' })],
    ['a validator binding', binding({ role: 'validator' })],
    ['a lens binding without a lens', (({ lens: _lens, ...rest }) => rest)(binding())],
    ['an unknown lens', binding({ lens: 'banana' })],
    ['a lens binding without an order', (({ order: _order, ...rest }) => rest)(binding())],
    ['a negative order', binding({ order: -1 })],
    ['a fractional order', binding({ order: 1.5 })],
  ])('rejects %s as a binding mismatch', (_name, value) => {
    expect(resolveLensBinding(value)).toEqual({
      kind: 'rejected',
      reason: 'binding_mismatch',
      detail: 'the binding does not name one lens slot',
    });
  });
});
