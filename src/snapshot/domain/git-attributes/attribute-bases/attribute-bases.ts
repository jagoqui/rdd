export const attributeBases = (logicalPath: string): Array<string> => {
  const segments = logicalPath.split('/');
  return segments.map((_, depth) => segments.slice(0, depth).join('/'));
};
