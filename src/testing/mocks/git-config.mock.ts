import type { GitConfig } from '#snapshot/domain/git-config/git-config.model.ts';

const BOOLEANS: ReadonlyMap<string, boolean> = new Map([
  ['true', true],
  ['false', false],
]);

export const createGitConfig = (values: Readonly<Record<string, string>> = {}): GitConfig => {
  const lookup = (section: string, key: string): string | undefined => values[`${section}.${key}`];
  return {
    get: (section, key) => lookup(section, key),
    getBool: (section, key, fallback) => BOOLEANS.get(lookup(section, key) ?? '') ?? fallback,
  };
};
