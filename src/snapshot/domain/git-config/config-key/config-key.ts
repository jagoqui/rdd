import { KEY_SEPARATOR } from '#snapshot/domain/git-config/git-config.constants.ts';

export const configKey = (section: string, subsection: string | undefined, key: string): string =>
  [section.toLowerCase(), subsection ?? '', key.toLowerCase()].join(KEY_SEPARATOR);
