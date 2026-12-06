const GITDIR_LINE = /^gitdir:\s*(.+?)\s*$/m;

export const parseGitdirFile = (text: string): string | undefined => GITDIR_LINE.exec(text)?.[1];
