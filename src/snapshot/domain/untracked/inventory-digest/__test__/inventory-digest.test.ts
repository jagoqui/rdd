import { inventoryDigest } from '#snapshot/domain/untracked/inventory-digest/inventory-digest.ts';

// Both values were computed outside this code with sha256 over `rdd.intended-untracked-inventory/v1`, a NUL,
// then for each path its decimal byte length, a NUL, the UTF-8 bytes and a NUL.
describe('inventoryDigest', () => {
  it('hashes the domain tag alone for an empty inventory', () => {
    expect(inventoryDigest([])).toBe('sha256:f5182086bc5fe2b9b33e2b492d0c167eb9fe2f239afc9b5d062d5aab2bf82400');
  });

  it('hashes the length-prefixed paths in order', () => {
    expect(inventoryDigest(['a.txt', 'dir/b.ts', 'é.md'])).toBe(
      'sha256:a54c6ed70019c4076d2f57de3528c2ffddf69c5c832c09426ac5c942ce01d39e',
    );
  });
});
