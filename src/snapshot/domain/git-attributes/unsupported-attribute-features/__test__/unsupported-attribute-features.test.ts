import type { Attributes } from '#snapshot/domain/git-attributes/git-attributes.model.ts';
import { unsupportedAttributeFeatures } from '#snapshot/domain/git-attributes/unsupported-attribute-features/unsupported-attribute-features.ts';

describe('unsupportedAttributeFeatures', () => {
  it.each<[string, Attributes, Array<string>]>([
    ['nothing for plain text', new Map([['text', true]]), []],
    ['a valued filter', new Map([['filter', 'lfs']]), ['filter']],
    ['a set filter', new Map([['filter', true]]), ['filter']],
    [
      'an unset filter or ident',
      new Map<string, string | boolean>([
        ['filter', false],
        ['ident', false],
      ]),
      [],
    ],
    ['ident', new Map([['ident', true]]), ['ident']],
    ['working-tree-encoding', new Map([['working-tree-encoding', 'UTF-16']]), ['working-tree-encoding']],
  ])('reports %s', (_, attributes, expected) => {
    expect(unsupportedAttributeFeatures(attributes)).toEqual(expected);
  });
});
