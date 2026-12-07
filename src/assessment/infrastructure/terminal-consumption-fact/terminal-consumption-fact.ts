import { createHash } from 'node:crypto';
import { join } from 'node:path';

const sha256Hex = (text: string): string => createHash('sha256').update(text).digest('hex');

export const repositoryKey = (repositoryRoot: string): string => `sha256:${sha256Hex(repositoryRoot)}`;

export const terminalFactPath = (reviewTransactionsDir: string, repository: string, identity: string): string =>
  join(reviewTransactionsDir, 'terminal-consumption', 'v1', `${sha256Hex(`${repository}\n${identity}`)}.json`);
