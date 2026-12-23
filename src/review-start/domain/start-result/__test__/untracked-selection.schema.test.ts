import { Ajv2020 } from 'ajv/dist/2020.js';
import selection from '#review-start/domain/start-result/rdd-review-intended-untracked-selection.schema.json' with {
  type: 'json',
};

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(selection);
const DIGEST = `sha256:${'a'.repeat(64)}`;
const base = {
  schema: 'rdd.review-intended-untracked-selection/v1',
  untracked_scope: 'select',
  expected_untracked_inventory: DIGEST,
  intended_untracked: ['notes.txt'],
};

describe('rdd.review-intended-untracked-selection/v1', () => {
  it.each([
    ['a selection of one path', base],
    ['an empty exclusion', { ...base, untracked_scope: 'exclude', intended_untracked: [] }],
  ])('accepts %s', (_name, value) => {
    expect(validate(value), JSON.stringify(validate.errors)).toBe(true);
  });

  it.each([
    ['an exclusion that names a path', { ...base, untracked_scope: 'exclude' }],
    ['a selection of nothing', { ...base, intended_untracked: [] }],
    ['a repeated path', { ...base, intended_untracked: ['a', 'a'] }],
    ['an empty path', { ...base, intended_untracked: [''] }],
    ['a malformed digest', { ...base, expected_untracked_inventory: 'abc' }],
    ['another scope', { ...base, untracked_scope: 'all' }],
    ['an unknown field', { ...base, extra: true }],
    ['another schema id', { ...base, schema: 'rdd.review-intended-untracked-selection/v2' }],
  ])('rejects %s', (_name, value) => {
    expect(validate(value)).toBe(false);
  });
});
