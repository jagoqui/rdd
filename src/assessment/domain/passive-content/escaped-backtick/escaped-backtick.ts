export const escapedBacktick = (value: string, index: number): boolean => {
  let backslashes = 0;
  while (value[index - backslashes - 1] === '\\') {
    backslashes += 1;
  }
  return backslashes % 2 === 1;
};
