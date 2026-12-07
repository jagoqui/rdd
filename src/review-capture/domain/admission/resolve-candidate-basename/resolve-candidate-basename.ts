export const resolveCandidateBasename = (
  manifestPaths: ReadonlyArray<string>,
): ((name: string) => string | undefined) => {
  const index = new Map<string, string | undefined>();
  for (const path of manifestPaths) {
    const slash = path.lastIndexOf('/');
    if (slash < 0) {
      continue;
    }
    const base = path.slice(slash + 1);
    index.set(base, index.has(base) && index.get(base) !== path ? undefined : path);
  }
  return (name) => (name === '' || name.includes('/') ? undefined : index.get(name));
};
