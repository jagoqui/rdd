const GOLDEN_DIRECTORY = '/testdata/golden/';
const GOLDEN_SUFFIX = '.golden';
const CURRENT_DIRECTORY_PREFIX = './';

export const isGeneratedGoldenPath = (path: string): boolean => {
  const trimmed = path.startsWith(CURRENT_DIRECTORY_PREFIX) ? path.slice(CURRENT_DIRECTORY_PREFIX.length) : path;
  const normalized = `/${trimmed}`;
  return normalized.includes(GOLDEN_DIRECTORY) && normalized.endsWith(GOLDEN_SUFFIX);
};
