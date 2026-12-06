import { isDefined } from '#shared/domain/is-defined/is-defined.ts';
import type { AttributeAssignment, AttributeRule } from '#snapshot/domain/git-attributes/git-attributes.model.ts';
import { globToRegExp } from '#snapshot/domain/git-attributes/glob-to-regexp/glob-to-regexp.ts';

const BUILTIN_MACROS: ReadonlyMap<string, ReadonlyArray<AttributeAssignment>> = new Map([
  [
    'binary',
    [
      ['diff', false],
      ['merge', false],
      ['text', false],
    ],
  ],
]);

const parseToken = (token: string): Array<AttributeAssignment> => {
  if (token.startsWith('-')) {
    return [[token.slice(1), false]];
  }
  if (token.startsWith('!')) {
    return [[token.slice(1), undefined]];
  }
  const equals = token.indexOf('=');
  if (equals >= 0) {
    return [[token.slice(0, equals), token.slice(equals + 1)]];
  }
  return [[token, true], ...(BUILTIN_MACROS.get(token) ?? [])];
};

const isIgnoredLine = (line: string): boolean => line === '' || line.startsWith('#') || line.startsWith('[attr]');

// gitattributes(5): negative and directory-only patterns never match files.
const parseLine = (rawLine: string): AttributeRule | undefined => {
  const line = rawLine.trim();
  if (isIgnoredLine(line)) {
    return undefined;
  }
  const [pattern, ...tokens] = line.split(/\s+/);
  if (pattern === undefined || pattern.startsWith('!') || pattern.endsWith('/')) {
    return undefined;
  }
  const anchored = pattern.includes('/');
  return {
    matcher: globToRegExp(anchored ? pattern.replace(/^\//, '') : pattern),
    basenameOnly: !anchored,
    assignments: tokens.flatMap(parseToken),
  };
};

export const parseAttributes = (text: string): Array<AttributeRule> =>
  text.split(/\r?\n/).map(parseLine).filter(isDefined);
