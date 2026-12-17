import { isAbsolute, join } from 'node:path';

// XDG base directory rule: an unset or relative XDG_CONFIG_HOME is ignored in favor of ~/.config.
export const reviewerKeyFilePath = (env: Readonly<Record<string, string | undefined>>, homeDir: string): string => {
  const xdg = env['XDG_CONFIG_HOME'];
  const base = xdg !== undefined && isAbsolute(xdg) ? xdg : join(homeDir, '.config');
  return join(base, 'rdd-mcp', 'reviewer-api-key');
};
