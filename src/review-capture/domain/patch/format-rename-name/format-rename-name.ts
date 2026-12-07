import { quotePath } from '#review-capture/domain/patch/quote-path/quote-path.ts';

const commonPrefix = (from: string, to: string): number => {
  let prefix = 0;
  for (let index = 0; index < Math.min(from.length, to.length) && from[index] === to[index]; index += 1) {
    if (from[index] === '/') {
      prefix = index + 1;
    }
  }
  return prefix;
};

const commonSuffix = (from: string, to: string, prefix: number): number => {
  const floor = prefix > 0 ? prefix - 1 : 0;
  let suffix = 0;
  let fromIndex = from.length;
  let toIndex = to.length;
  while (fromIndex >= floor && toIndex >= floor && from.charAt(fromIndex) === to.charAt(toIndex)) {
    if (from.charAt(fromIndex) === '/') {
      suffix = from.length - fromIndex;
    }
    fromIndex -= 1;
    toIndex -= 1;
  }
  return suffix;
};

export const formatRenameName = (oldPath: string, newPath: string): string => {
  const quotedOld = quotePath(oldPath);
  const quotedNew = quotePath(newPath);
  if (quotedOld !== oldPath || quotedNew !== newPath) {
    return `${quotedOld} => ${quotedNew}`;
  }
  const prefix = commonPrefix(oldPath, newPath);
  const suffix = commonSuffix(oldPath, newPath, prefix);
  const oldMiddle = oldPath.slice(prefix, Math.max(prefix, oldPath.length - suffix));
  const newMiddle = newPath.slice(prefix, Math.max(prefix, newPath.length - suffix));
  if (prefix + suffix === 0) {
    return `${oldMiddle} => ${newMiddle}`;
  }
  return `${oldPath.slice(0, prefix)}{${oldMiddle} => ${newMiddle}}${oldPath.slice(oldPath.length - suffix)}`;
};
