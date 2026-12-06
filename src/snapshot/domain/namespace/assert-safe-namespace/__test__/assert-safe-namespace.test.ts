import { assertSafeNamespace } from '#snapshot/domain/namespace/assert-safe-namespace/assert-safe-namespace.ts';

describe('assertSafeNamespace', () => {
  it.each(['rdd', 'a.b_c-1', '9'])('accepts %j', (namespace) => {
    expect(() => assertSafeNamespace(namespace)).not.toThrow();
  });

  it.each(['', '.', '..', 'a/b', '-x', 'a b'])('rejects %j', (namespace) => {
    expect(() => assertSafeNamespace(namespace)).toThrow(`invalid namespace ${JSON.stringify(namespace)}`);
  });
});
