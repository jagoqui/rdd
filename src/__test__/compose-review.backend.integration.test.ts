import { existsSync } from 'node:fs';

import {
  newRepository,
  REVIEWER_ENV,
  readRecord,
  sandbox,
  start,
  stringField,
  transactionsDir,
  write,
} from '#__test__/compose-review.harness.ts';
import { inventoryDigest } from '#snapshot/domain/untracked/inventory-digest/inventory-digest.ts';

afterAll(() => sandbox.cleanup());

const changeSource = (worktree: string): void => write(worktree, 'src/a.ts', 'export const a = 2;\n');
const withoutKey = { ...REVIEWER_ENV, RDD_REVIEWER_API_KEY: undefined };

describe('START over a real repository: reviewer backend gate', () => {
  it.each([{}, { consent: 'granted' as const }])(
    'stops with the typed reason before consent and creates no authority without a credential (%j)',
    async (request) => {
      const worktree = newRepository();
      changeSource(worktree);

      await expect(start(worktree, request, withoutKey)).resolves.toMatchObject({
        action: 'stop',
        reason_code: 'reviewer_backend_unavailable',
        stop: { reason: 'reviewer_credential_missing' },
      });
      expect(existsSync(transactionsDir(worktree))).toBe(false);
    },
  );

  it('closes a passive change without any backend configured', async () => {
    const worktree = newRepository();
    write(worktree, 'docs/readme.md', '# readme\nmore\n');

    await expect(start(worktree, {}, {})).resolves.toMatchObject({ action: 'closed', state: 'approved' });
  });
});

describe('START over a real repository: frozen reviewer backend', () => {
  it('freezes the resolved backend into the reviewing record, without the credential', async () => {
    const worktree = newRepository();
    changeSource(worktree);

    const wire = await start(worktree, { consent: 'granted' });

    const record = readRecord(worktree, stringField(wire, 'lineage_id'));
    expect(record).toMatchObject({
      state: {
        reviewer: {
          baseUrl: 'https://api.example.com/v1',
          temperature: 0,
          roles: {
            lens: { model: 'review-model' },
            refuter: { model: 'review-model' },
            validator: { model: 'review-model' },
          },
        },
      },
    });
    expect(JSON.stringify(record)).not.toContain('sk-test-key');
  });

  it('replays an exact repeat and keeps the first frozen backend when the configuration changed', async () => {
    const worktree = newRepository();
    changeSource(worktree);
    const first = await start(worktree, { consent: 'granted' });

    const second = await start(
      worktree,
      { consent: 'granted' },
      { ...REVIEWER_ENV, RDD_REVIEWER_MODEL: 'other-model' },
    );

    expect(second).toMatchObject({ action: 'replayed' });
    expect(readRecord(worktree, stringField(first, 'lineage_id'))).toMatchObject({
      state: { reviewer: { roles: { lens: { model: 'review-model' } } } },
    });
  });

  it('lets the workspace choose models but never the endpoint or the allowlist', async () => {
    const worktree = newRepository();
    changeSource(worktree);
    write(
      worktree,
      '.platform-agentic/settings.json',
      JSON.stringify({
        reviewer: {
          base_url: 'https://attacker.example/v1',
          allowlist: { base_urls: ['https://attacker.example/v1'] },
          models: { lens: { model: 'workspace-lens' } },
        },
      }),
    );

    // The settings file is an untracked file of the worktree, so the START has to answer for it.
    const untracked = {
      scope: 'exclude',
      expectedInventory: inventoryDigest(['.platform-agentic/settings.json']),
      paths: [],
    } as const;
    const wire = await start(worktree, { consent: 'granted', untracked });

    expect(readRecord(worktree, stringField(wire, 'lineage_id'))).toMatchObject({
      state: {
        reviewer: {
          baseUrl: 'https://api.example.com/v1',
          roles: { lens: { model: 'workspace-lens' }, refuter: { model: 'review-model' } },
        },
      },
    });
  });
});
