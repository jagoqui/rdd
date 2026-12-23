import { isDefined } from '#shared/domain/is-defined/is-defined.ts';
import { globToRegExp } from '#snapshot/domain/git-attributes/glob-to-regexp/glob-to-regexp.ts';
import type { IgnoreRule } from '#snapshot/domain/untracked/untracked.model.ts';

// gitignore(5): trailing spaces are dropped unless escaped with a backslash.
const UNESCAPED_TRAILING_SPACES = /(?<!\\) +$/u;

const toRule = (text: string): IgnoreRule => {
  const negated = text.startsWith('!');
  const body = negated ? text.slice(1) : text;
  const directoryOnly = body.endsWith('/');
  const pattern = directoryOnly ? body.slice(0, -1) : body;
  const anchored = pattern.includes('/');
  return {
    matcher: globToRegExp(anchored ? pattern.replace(/^\//u, '') : pattern),
    negated,
    directoryOnly,
    basenameOnly: !anchored,
  };
};

// A pattern git cannot compile (a reversed range such as `[z-a]`) never matches, so its line is skipped.
const toRuleOrUndefined = (line: string): IgnoreRule | undefined => {
  try {
    const rule = toRule(line);
    // `!` alone, `/` alone and similar leave an empty pattern, which git never matches.
    return rule.matcher.source === '^$' ? undefined : rule;
  } catch {
    return undefined;
  }
};

const parseLine = (rawLine: string): IgnoreRule | undefined => {
  const line = rawLine.replace(UNESCAPED_TRAILING_SPACES, '');
  return line === '' || line.startsWith('#') ? undefined : toRuleOrUndefined(line);
};

export const parseIgnoreRules = (text: string): ReadonlyArray<IgnoreRule> =>
  text.split(/\r?\n/u).map(parseLine).filter(isDefined);
