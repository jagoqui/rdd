import type { IgnoreDecision, IgnoreLayer, IgnoreRule } from '#snapshot/domain/untracked/untracked.model.ts';

const relativeTo = (base: string, path: string): string | undefined => {
  if (base === '') {
    return path;
  }
  return path.startsWith(`${base}/`) ? path.slice(base.length + 1) : undefined;
};

const basenameOf = (path: string): string => path.slice(path.lastIndexOf('/') + 1);

const matches = (rule: IgnoreRule, relative: string, isDirectory: boolean): boolean =>
  (isDirectory || !rule.directoryOnly) && rule.matcher.test(rule.basenameOnly ? basenameOf(relative) : relative);

// The last matching rule of a layer wins.
const decideIn = ({ base, rules }: IgnoreLayer, path: string, isDirectory: boolean): IgnoreDecision | undefined => {
  const relative = relativeTo(base, path);
  if (relative === undefined) {
    return undefined;
  }
  const rule = rules.findLast((candidate) => matches(candidate, relative, isDirectory));
  if (rule === undefined) {
    return undefined;
  }
  return rule.negated ? 'included' : 'ignored';
};

// `layers` run from the highest precedence (the deepest `.gitignore`) to the lowest (the global excludes file):
// the first layer that has a matching rule decides. A path no rule names is not ignored.
export const decideIgnore = (
  layers: ReadonlyArray<IgnoreLayer>,
  path: string,
  isDirectory: boolean,
): IgnoreDecision => {
  for (const layer of layers) {
    const decision = decideIn(layer, path, isDirectory);
    if (decision !== undefined) {
      return decision;
    }
  }
  return 'included';
};
