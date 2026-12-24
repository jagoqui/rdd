import { existsSync } from 'node:fs';
import { basename } from 'node:path';
import {
  disableClone,
  newRepository,
  sandbox,
  stringField,
  transactionsDir,
  write,
} from '#__test__/compose-review.harness.ts';
import { field, runSelecting } from '#__test__/compose-verb-handlers-core.fixture.ts';

afterAll(() => sandbox.cleanup());

const CONTRACT = '--contract=rdd.review-integration/v2';

const commandOf = (wire: object): ReadonlyArray<string> => {
  const transition = field(wire, 'next_transition');
  const line = typeof transition === 'object' && transition !== null ? stringField(transition, 'command') : '';
  return line.split(' ').slice(1);
};

describe('review of a repository chosen by name', () => {
  it('carries the repository in every continuation and keeps the workspace untouched', async () => {
    const workspace = newRepository();
    const other = newRepository();
    write(other, 'src/a.ts', 'export const a = 2;\n');
    const name = basename(other);
    const roots = [other];

    const preflight = await runSelecting(workspace, roots, ['status', CONTRACT, `--repository=${name}`, '--agent=x']);
    expect(preflight.isError).toBe(false);
    const startTokens = commandOf(preflight.body);
    expect(startTokens).toContain(`--repository=${name}`);

    const consent = await runSelecting(workspace, roots, ['start', ...startTokens]);
    expect(consent.body).toMatchObject({ action: 'consent_required', headline: expect.stringContaining(`(${name})`) });
    const granted = JSON.stringify(consent.body).includes(`--consent=granted --repository=${name}`);
    expect(granted).toBe(true);

    const started = await runSelecting(workspace, roots, ['start', ...startTokens, '--consent=granted']);
    expect(started.body).toMatchObject({ action: 'created' });
    expect(commandOf(started.body)).toContain(`--repository=${name}`);
    const next = await runSelecting(workspace, roots, ['status', ...commandOf(started.body)]);
    expect(next.body).toMatchObject({ action: 'collect' });
    expect(JSON.stringify(next.body)).toContain(`--repository=${name}`);
    expect(existsSync(transactionsDir(other))).toBe(true);
    expect(existsSync(transactionsDir(workspace))).toBe(false);
  });

  it('keeps the enable continuation of a disabled repository on that repository', async () => {
    const workspace = newRepository();
    const other = newRepository();
    write(other, 'src/a.ts', 'export const a = 2;\n');
    await disableClone(other);

    const result = await runSelecting(
      workspace,
      [other],
      ['start', CONTRACT, `--repository=${basename(other)}`, '--consent=granted'],
    );

    expect(JSON.stringify(result.body)).toContain(`"--repository","${basename(other)}"`);
    expect(JSON.stringify(result.body)).toContain('rdd_disabled');
  });

  it('refuses a name the server did not allow and writes nothing anywhere', async () => {
    const workspace = newRepository();
    write(workspace, 'src/a.ts', 'export const a = 2;\n');

    const result = await runSelecting(workspace, [], ['start', CONTRACT, '--repository=other', '--consent=granted']);

    expect(result).toMatchObject({ isError: true, body: { code: 'repository_unknown' } });
    expect(existsSync(transactionsDir(workspace))).toBe(false);
  });
});
