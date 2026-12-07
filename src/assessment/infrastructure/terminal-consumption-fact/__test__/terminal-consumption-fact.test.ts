import { createHash } from 'node:crypto';
import { join } from 'node:path';

import {
  repositoryKey,
  terminalFactPath,
} from '#assessment/infrastructure/terminal-consumption-fact/terminal-consumption-fact.ts';

const sha = (text: string): string => createHash('sha256').update(text).digest('hex');

describe('terminal consumption fact layout', () => {
  it('keys the repository by the digest of its root', () => {
    expect(repositoryKey('/repo')).toBe(`sha256:${sha('/repo')}`);
  });

  it('stores the fact under the digest of the repository key and the target identity', () => {
    const identity = `sha256:${'a'.repeat(64)}`;

    expect(terminalFactPath('/dir', repositoryKey('/repo'), identity)).toBe(
      join('/dir', 'terminal-consumption', 'v1', `${sha(`${repositoryKey('/repo')}\n${identity}`)}.json`),
    );
  });
});
