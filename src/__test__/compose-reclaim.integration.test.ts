import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { Ajv2020 } from 'ajv/dist/2020.js';

import { newRepository, transactionsDir, write } from '#__test__/compose-review.harness.ts';
import { run, sandbox, stringField } from '#__test__/compose-verb-handlers-core.fixture.ts';
import { PUBLISHED_SCHEMAS } from '#compose-verb-handlers-core-schemas.constants.ts';

afterAll(() => sandbox.cleanup());

const reclaim = (worktree: string, lineage: string) =>
  run(worktree, ['reclaim', `--lineage=${lineage}`, '--reason=left by a crash', '--actor=maintainer']);

const incomplete = (worktree: string, lineage: string, files: Readonly<Record<string, string>> = {}): string => {
  const directory = join(transactionsDir(worktree), 'v2', lineage);
  mkdirSync(directory, { recursive: true });
  for (const [name, content] of Object.entries(files)) {
    writeFileSync(join(directory, name), content);
  }
  return directory;
};

describe('reclaim verb over a real repository', () => {
  it('quarantines an incomplete lineage in the published shape and keeps its bytes', async () => {
    const worktree = newRepository();
    const source = incomplete(worktree, 'half-made', { stray: 'kept' });

    const result = await reclaim(worktree, 'half-made');

    expect(result).toMatchObject({
      isError: false,
      body: {
        schema: 'rdd.review-reclaimed/v1',
        operation: 'review/reclaim',
        lineage_id: 'half-made',
        residue: ['stray'],
      },
    });
    const schema = PUBLISHED_SCHEMAS.get('rdd.review-reclaimed/v1');
    expect(new Ajv2020({ strict: true, allErrors: true }).compile(schema ?? {})(result.body)).toBe(true);
    const quarantine = stringField(result.body, 'quarantine_path');
    expect(existsSync(source)).toBe(false);
    expect(readFileSync(join(quarantine, 'residue', 'stray'), 'utf8')).toBe('kept');
    expect(readdirSync(join(transactionsDir(worktree), 'quarantine'))).toHaveLength(1);
  });

  it('refuses a lineage that holds authority and leaves it untouched', async () => {
    const worktree = newRepository();
    write(worktree, 'src/a.ts', 'export const a = 2;\n');
    const lineage = stringField((await run(worktree, ['start', '--consent=granted'])).body, 'lineage_id');

    const result = await reclaim(worktree, lineage);

    expect(result).toMatchObject({ isError: true, body: { code: 'authority_present', operation: 'review.reclaim' } });
    expect(existsSync(join(transactionsDir(worktree), 'v2', lineage, 'review-state.json'))).toBe(true);
    expect(existsSync(join(transactionsDir(worktree), 'quarantine'))).toBe(false);
  });

  it('refuses a missing lineage, a non-file entry and a malformed request', async () => {
    const worktree = newRepository();
    mkdirSync(join(incomplete(worktree, 'nested'), 'dir'));

    await expect(reclaim(worktree, 'nowhere')).resolves.toMatchObject({ body: { code: 'authority_absent' } });
    await expect(reclaim(worktree, 'nested')).resolves.toMatchObject({ body: { code: 'residue_unsupported' } });
    await expect(run(worktree, ['reclaim', '--lineage=nested'])).resolves.toMatchObject({
      body: { code: 'request_invalid' },
    });
  });

  it('is not gated by the mode switch', async () => {
    const worktree = newRepository();
    incomplete(worktree, 'half-made');
    await run(worktree, ['mode', 'disable', '--scope=clone']);

    await expect(reclaim(worktree, 'half-made')).resolves.toMatchObject({ isError: false });
  });
});
