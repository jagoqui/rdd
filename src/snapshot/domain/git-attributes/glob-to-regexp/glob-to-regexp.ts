interface GlobToken {
  readonly source: string;
  readonly consumed: number;
}

const REGEXP_SPECIAL = /[.*+?^${}()|[\]\\/]/g;

const escapeRegExp = (text: string): string => text.replace(REGEXP_SPECIAL, '\\$&');

const doubleStar = (pattern: string, index: number): GlobToken | undefined => {
  const isDouble = pattern[index + 1] === '*';
  const atStart = index === 0 || pattern[index - 1] === '/';
  const atEnd = index + 2 === pattern.length || pattern[index + 2] === '/';
  if (!(isDouble && atStart && atEnd)) {
    return undefined;
  }
  return index + 2 === pattern.length ? { source: '.*', consumed: 1 } : { source: '(?:.*/)?', consumed: 2 };
};

// wildmatch POSIX classes, ASCII only, as the body of a JavaScript character class.
const POSIX_CLASSES: ReadonlyMap<string, string> = new Map([
  ['alpha', 'a-zA-Z'],
  ['digit', '0-9'],
  ['alnum', 'a-zA-Z0-9'],
  ['upper', 'A-Z'],
  ['lower', 'a-z'],
  ['space', ' \\t\\n\\r\\f\\v'],
  ['blank', ' \\t'],
  ['punct', '!-\\/:-@\\[-`{-~'],
  ['print', ' -~'],
  ['graph', '!-~'],
  ['cntrl', '\\x00-\\x1f\\x7f'],
  ['xdigit', '0-9A-Fa-f'],
]);

const CLASS_SPECIAL = /[\\\][^]/u;

interface BracketScan {
  readonly body: string;
  readonly end: number;
}

// Scans from just after `[` (and an optional `!` or `^`). A `]` that comes first is a literal member;
// `[:name:]` is a POSIX class. Returns `undefined` when the bracket is never closed.
const scanBracket = (pattern: string, from: number): BracketScan | undefined => {
  let body = '';
  for (let index = from; index < pattern.length; index += 1) {
    const char = pattern.charAt(index);
    const posix = char === '[' && pattern[index + 1] === ':' ? pattern.indexOf(':]', index + 2) : -1;
    const posixClass = posix < 0 ? undefined : POSIX_CLASSES.get(pattern.slice(index + 2, posix));
    if (posixClass !== undefined) {
      body += posixClass;
      index = posix + 1;
    } else if (char === ']' && index > from) {
      return { body, end: index };
    } else {
      body += CLASS_SPECIAL.test(char) ? `\\${char}` : char;
    }
  }
  return undefined;
};

const bracketExpression = (pattern: string, index: number): GlobToken => {
  const negated = pattern[index + 1] === '!' || pattern[index + 1] === '^';
  const scan = scanBracket(pattern, index + (negated ? 2 : 1));
  if (scan === undefined) {
    return { source: '\\[', consumed: 0 };
  }
  return { source: `[${negated ? '^' : ''}${scan.body}]`, consumed: scan.end - index };
};

const translate = (pattern: string, index: number): GlobToken => {
  const char = pattern.charAt(index);
  if (char === '*') {
    return doubleStar(pattern, index) ?? { source: '[^/]*', consumed: 0 };
  }
  if (char === '?') {
    return { source: '[^/]', consumed: 0 };
  }
  if (char === '[') {
    return bracketExpression(pattern, index);
  }
  const next = pattern[index + 1];
  if (char === '\\' && next !== undefined) {
    return { source: escapeRegExp(next), consumed: 1 };
  }
  return { source: escapeRegExp(char), consumed: 0 };
};

// git wildmatch subset used by gitattributes: `*`, `?`, `[...]`, `[!...]`, leading, trailing and inner `**`.
export const globToRegExp = (pattern: string): RegExp => {
  let source = '';
  for (let index = 0; index < pattern.length; index += 1) {
    const token = translate(pattern, index);
    source += token.source;
    index += token.consumed;
  }
  return new RegExp(`^${source}$`, 'u');
};
