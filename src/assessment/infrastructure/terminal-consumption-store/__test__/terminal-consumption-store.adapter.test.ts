import { createHash } from 'node:crypto';
import { join } from 'node:path';

import { createTerminalConsumptionStore } from '#assessment/infrastructure/terminal-consumption-store/terminal-consumption-store.adapter.ts';
import { createFileStat } from '#testing/mocks/file-stat.mock.ts';
import type { InMemoryFsContent } from '#testing/mocks/in-memory-fs-content.model.ts';
import { createRepositoryFsMock } from '#testing/mocks/repository-fs.mock.ts';

const DIR = '/repo/.git/rdd/review-transactions';
const ROOT = '/repo';
const TARGET = `sha256:${'a'.repeat(64)}`;
const sha = (text: string): string => createHash('sha256').update(text).digest('hex');
const REPOSITORY = `sha256:${sha(ROOT)}`;
const FACT_PATH = join(DIR, 'terminal-consumption', 'v1', `${sha(`${REPOSITORY}\n${TARGET}`)}.json`);
const LINEAGE_DIR = join(DIR, 'v2', 'lineage-one');
const fact = (overrides: Record<string, unknown> = {}): string =>
  JSON.stringify({
    schema: 'rdd.review-terminal-consumption/v1',
    repository: REPOSITORY,
    target: TARGET,
    lineage: 'lineage-one',
    ...overrides,
  });
const regular = (size = 100) => createFileStat({ kind: 'file', size });
const consumed = (content: InMemoryFsContent) =>
  createTerminalConsumptionStore({
    fs: createRepositoryFsMock(content),
    reviewTransactionsDir: DIR,
    repositoryRoot: ROOT,
  }).isConsumed(TARGET);

describe('terminal consumption store', () => {
  it('is not consumed without a fact', async () => {
    await expect(consumed({})).resolves.toBe(false);
  });

  it('is consumed when the fact binds this repository and target and the lineage was burned', async () => {
    await expect(consumed({ stats: { [FACT_PATH]: regular() }, files: { [FACT_PATH]: fact() } })).resolves.toBe(true);
  });

  it('is not consumed while the lineage still exists', async () => {
    const content = {
      stats: { [FACT_PATH]: regular(), [LINEAGE_DIR]: createFileStat({ kind: 'directory' }) },
      files: { [FACT_PATH]: fact() },
    };

    await expect(consumed(content)).resolves.toBe(false);
  });

  it.each([
    ['not a regular file', { stats: { [FACT_PATH]: createFileStat({ kind: 'symlink' }) }, files: {} }],
    ['oversized', { stats: { [FACT_PATH]: regular(4097) }, files: { [FACT_PATH]: fact() } }],
    ['not JSON', { stats: { [FACT_PATH]: regular() }, files: { [FACT_PATH]: 'nope' } }],
    ['another schema', { stats: { [FACT_PATH]: regular() }, files: { [FACT_PATH]: fact({ schema: 'x/v1' }) } }],
    [
      'another repository',
      { stats: { [FACT_PATH]: regular() }, files: { [FACT_PATH]: fact({ repository: 'sha256:0' }) } },
    ],
    ['another target', { stats: { [FACT_PATH]: regular() }, files: { [FACT_PATH]: fact({ target: 'sha256:0' }) } }],
    [
      'a bad lineage id',
      { stats: { [FACT_PATH]: regular() }, files: { [FACT_PATH]: fact({ lineage: 'Bad_Lineage' }) } },
    ],
    ['a missing field', { stats: { [FACT_PATH]: regular() }, files: { [FACT_PATH]: JSON.stringify({ schema: 1 }) } }],
    ['a JSON scalar', { stats: { [FACT_PATH]: regular() }, files: { [FACT_PATH]: '3' } }],
  ])('refuses a fact that is %s instead of guessing', async (_label, content) => {
    await expect(consumed(content)).rejects.toThrow(expect.objectContaining({ code: 'terminal_consumption_invalid' }));
  });
});
