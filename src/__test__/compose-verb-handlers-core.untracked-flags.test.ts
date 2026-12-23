import { rangeRequestOf } from '#compose-verb-handlers-core-candidate.ts';
import { hasInvalidUntracked, untrackedFlagsOf } from '#compose-verb-handlers-core-untracked.ts';

const digest = 'sha256:ffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffffff';
const selection = (value: unknown): string => JSON.stringify(value);
const body = (scope: string, paths: ReadonlyArray<string>) => ({
  schema: 'rdd.review-intended-untracked-selection/v1',
  untracked_scope: scope,
  expected_untracked_inventory: digest,
  intended_untracked: paths,
});

describe('untrackedFlagsOf', () => {
  it('sees no declaration when no flag names one', () => {
    expect(untrackedFlagsOf({ 'base-ref': 'main' })).toEqual({ kind: 'absent' });
    expect(rangeRequestOf({})).toEqual({ committedOnly: false });
  });

  it('reads the manual flags, splitting the repeated paths on NUL', () => {
    const flags = {
      'untracked-scope': 'select',
      'expected-untracked-inventory': digest,
      'intended-untracked': 'a b.ts\0dir/c.ts',
    };
    expect(untrackedFlagsOf(flags)).toEqual({
      kind: 'declared',
      declaration: { scope: 'select', expectedInventory: digest, paths: ['a b.ts', 'dir/c.ts'] },
    });
    expect(rangeRequestOf(flags)).toMatchObject({ untracked: { scope: 'select' } });
  });

  it('reads an exclude declaration with no path', () => {
    expect(untrackedFlagsOf({ 'untracked-scope': 'exclude', 'expected-untracked-inventory': digest })).toEqual({
      kind: 'declared',
      declaration: { scope: 'exclude', expectedInventory: digest, paths: [] },
    });
  });

  it('reads the schema-bound selection', () => {
    expect(untrackedFlagsOf({ 'intended-untracked-selection': selection(body('select', ['x.ts'])) })).toEqual({
      kind: 'declared',
      declaration: { scope: 'select', expectedInventory: digest, paths: ['x.ts'] },
    });
  });
});

describe('untrackedFlagsOf refusals', () => {
  it.each([
    ['an unknown scope', { 'untracked-scope': 'all', 'expected-untracked-inventory': digest }],
    ['a scope without the expected inventory', { 'untracked-scope': 'exclude' }],
    [
      'an expected inventory that is not a digest',
      { 'untracked-scope': 'exclude', 'expected-untracked-inventory': 'x' },
    ],
    ['the expected inventory without a scope', { 'expected-untracked-inventory': digest }],
    ['paths without a scope', { 'intended-untracked': 'a.ts' }],
    [
      'exclude with a path',
      { 'untracked-scope': 'exclude', 'expected-untracked-inventory': digest, 'intended-untracked': 'a' },
    ],
    ['select with no path', { 'untracked-scope': 'select', 'expected-untracked-inventory': digest }],
    [
      'a repeated path',
      { 'untracked-scope': 'select', 'expected-untracked-inventory': digest, 'intended-untracked': 'a\0a' },
    ],
    [
      'an empty path',
      { 'untracked-scope': 'select', 'expected-untracked-inventory': digest, 'intended-untracked': 'a\0' },
    ],
    ['a selection that is not JSON', { 'intended-untracked-selection': '{' }],
    ['a selection that is not an object', { 'intended-untracked-selection': '[1]' }],
    [
      'a selection of another schema',
      { 'intended-untracked-selection': selection({ ...body('exclude', []), schema: 'x' }) },
    ],
    [
      'a selection with an extra key',
      { 'intended-untracked-selection': selection({ ...body('exclude', []), more: 1 }) },
    ],
    [
      'a selection together with the manual flags',
      { 'intended-untracked-selection': selection(body('exclude', [])), 'untracked-scope': 'exclude' },
    ],
    [
      'a declaration on the staged projection',
      { projection: 'staged', 'untracked-scope': 'exclude', 'expected-untracked-inventory': digest },
    ],
    [
      'select on a committed range',
      {
        'base-ref': 'main',
        'committed-only': 'true',
        'untracked-scope': 'select',
        'expected-untracked-inventory': digest,
        'intended-untracked': 'a',
      },
    ],
    [
      'select on a base ref without the overlay',
      {
        'base-ref': 'main',
        'untracked-scope': 'select',
        'expected-untracked-inventory': digest,
        'intended-untracked': 'a',
      },
    ],
  ])('is invalid for %s', (_name, flags) => {
    expect(hasInvalidUntracked(flags)).toBe(true);
  });
});

describe('untrackedFlagsOf acceptances', () => {
  it('accepts select with committed-only alone, which freezes the workspace and reads it', () => {
    expect(
      hasInvalidUntracked({
        'committed-only': 'true',
        'untracked-scope': 'select',
        'expected-untracked-inventory': digest,
        'intended-untracked': 'a',
      }),
    ).toBe(false);
  });

  it('accepts select over a base ref with the overlay and exclude over a committed range', () => {
    const select = { 'untracked-scope': 'select', 'expected-untracked-inventory': digest, 'intended-untracked': 'a' };
    expect(hasInvalidUntracked({ ...select, 'base-ref': 'main', 'workspace-overlay': 'true' })).toBe(false);
    expect(
      hasInvalidUntracked({
        'committed-only': 'true',
        'untracked-scope': 'exclude',
        'expected-untracked-inventory': digest,
      }),
    ).toBe(false);
  });
});
