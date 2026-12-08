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

const bracketExpression = (pattern: string, index: number): GlobToken => {
  const close = pattern.indexOf(']', index + 2);
  if (close < 0) {
    return { source: '\\[', consumed: 0 };
  }
  const body = pattern.slice(index + 1, close);
  const negated = body.startsWith('!') ? `^${body.slice(1)}` : body;
  return { source: `[${negated.replace(/\\/g, '\\\\')}]`, consumed: close - index };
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
