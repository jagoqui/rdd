const ESCAPES: ReadonlyMap<string, string> = new Map([
  ['n', '\n'],
  ['t', '\t'],
  ['b', '\b'],
]);

const unescapeCharacter = (next: string | undefined): string => (next === undefined ? '' : (ESCAPES.get(next) ?? next));

const isCommentStart = (char: string): boolean => char === '#' || char === ';';

const isBlank = (char: string): boolean => char === ' ' || char === '\t';

// git config.c parse_value: quotes toggle, backslash escapes, inline comments, inner blanks kept, edges trimmed.
export const parseConfigValue = (raw: string): string => {
  let result = '';
  let quoted = false;
  let pendingSpace = '';
  const append = (text: string): void => {
    result += pendingSpace + text;
    pendingSpace = '';
  };
  for (let index = 0; index < raw.length; index += 1) {
    const char = raw.charAt(index);
    if (!quoted && isCommentStart(char)) {
      break;
    }
    if (char === '"') {
      quoted = !quoted;
      append('');
    } else if (char === '\\') {
      index += 1;
      append(unescapeCharacter(raw[index]));
    } else if (quoted || !isBlank(char)) {
      append(char);
    } else if (result !== '') {
      pendingSpace += char;
    }
  }
  return result;
};
