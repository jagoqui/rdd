import { startsWithKeyword } from '#assessment/domain/passive-content/starts-with-keyword/starts-with-keyword.ts';

describe('startsWithKeyword', () => {
  it.each([
    ['import', true],
    ['import Widget from "x"', true],
    ['import/* runtime */Widget', true],
    ['import{a}', true],
    ['importÉ', true],
    ['importance', false],
    ['import2', false],
    ['import_', false],
    ['import$', false],
    ['Import', false],
    ['impor', false],
    ['', false],
  ])('judges %j as a start with the keyword import: %s', (value, expected) => {
    expect(startsWithKeyword(value, 'import')).toBe(expected);
  });
});
