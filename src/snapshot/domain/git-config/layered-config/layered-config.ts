import { configKey } from '#snapshot/domain/git-config/config-key/config-key.ts';
import { FALSE_VALUES, IMPLICIT_TRUE, TRUE_VALUES } from '#snapshot/domain/git-config/git-config.constants.ts';
import type { ConfigValues, GitConfig } from '#snapshot/domain/git-config/git-config.model.ts';

const toBool = (value: string | undefined, fallback: boolean): boolean => {
  if (value === undefined) {
    return fallback;
  }
  const normalized = value.toLowerCase();
  if (value === IMPLICIT_TRUE || TRUE_VALUES.has(normalized)) {
    return true;
  }
  return FALSE_VALUES.has(normalized) ? false : fallback;
};

// Later layers win (system < global < local < worktree), like git.
export const layeredConfig = (layers: ReadonlyArray<ConfigValues>): GitConfig => {
  const merged = new Map(layers.flatMap((layer) => [...layer]));
  return {
    get: (section, key, subsection) => {
      const value = merged.get(configKey(section, subsection, key));
      return value === IMPLICIT_TRUE ? 'true' : value;
    },
    getBool: (section, key, fallback, subsection) => toBool(merged.get(configKey(section, subsection, key)), fallback),
  };
};
