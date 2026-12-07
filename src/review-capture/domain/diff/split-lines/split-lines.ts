export const splitLines = (text: string): ReadonlyArray<string> => {
  const lines: Array<string> = [];
  let start = 0;
  for (let newline = text.indexOf('\n'); newline !== -1; newline = text.indexOf('\n', start)) {
    lines.push(text.slice(start, newline + 1));
    start = newline + 1;
  }
  return start < text.length ? [...lines, text.slice(start)] : lines;
};
