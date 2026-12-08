import { existsSync } from 'node:fs';
import { join } from 'node:path';

import { Ajv2020 } from 'ajv/dist/2020.js';
import {
  acknowledge,
  argumentValue,
  bound,
  newRepository,
  preflight,
  readRecord,
  sandbox,
  start,
  stringField,
  transactionsDir,
  write,
} from '#__test__/compose-review.harness.ts';
import { createAcknowledgePorts } from '#compose-acknowledge.ts';
import acknowledgedSchema from '#review-acknowledge/domain/acknowledged-wire/rdd-review-acknowledged.schema.json' with {
  type: 'json',
};
import { createNodeExclusiveFileWriter } from '#shared/infrastructure/node-exclusive-file-writer/node-exclusive-file-writer.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { freezeCurrentChanges } from '#snapshot/application/freeze-current-changes/freeze-current-changes.use-case.ts';
import { freezeFixDiff } from '#snapshot/application/freeze-fix-diff/freeze-fix-diff.use-case.ts';
import { createRepositoryPorts } from '#snapshot/infrastructure/repository-ports/create-repository-ports.ts';

afterAll(() => sandbox.cleanup());

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(acknowledgedSchema);

const approvedPassive = async () => {
  const worktree = newRepository();
  write(worktree, 'docs/readme.md', '# readme\nmore\n');
  const closed = await start(worktree);
  const pending = await bound(worktree, { lineage: stringField(closed, 'lineage_id') });
  return {
    worktree,
    lineage: stringField(closed, 'lineage_id'),
    request: {
      lineage: argumentValue(pending, 'lineage'),
      target: argumentValue(pending, 'target'),
      expectedRevision: argumentValue(pending, 'expected-revision'),
      token: argumentValue(pending, 'token'),
    },
  };
};

describe('acknowledge-approved from a sibling worktree', () => {
  it('records the consumption for the worktree the lineage belongs to', async () => {
    const { worktree, request } = await approvedPassive();
    const sibling = join(sandbox.makeTempDir('rdd-sibling-'), 'wt');
    sandbox.git(worktree, ['worktree', 'add', '--detach', sibling]);

    await expect(acknowledge(sibling, request)).resolves.toMatchObject({ kind: 'acknowledged' });

    await expect(preflight(worktree)).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'target_already_acknowledged',
    });
  });
});

describe('acknowledge-approved over a real repository', () => {
  it('burns the approved authority with the exact token and leaves the target consumed', async () => {
    const { worktree, lineage, request } = await approvedPassive();

    const outcome = await acknowledge(worktree, request);

    expect(outcome).toMatchObject({
      kind: 'acknowledged',
      wire: {
        lineage_id: lineage,
        target_identity: request.target,
        consumed_revision: request.expectedRevision,
        authority: 'burned',
      },
    });
    expect(validate(outcome.kind === 'acknowledged' ? outcome.wire : undefined), JSON.stringify(validate.errors)).toBe(
      true,
    );
    expect(existsSync(join(transactionsDir(worktree), 'v2', lineage))).toBe(false);
    await expect(preflight(worktree)).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'target_already_acknowledged',
    });
    await expect(bound(worktree, { lineage })).resolves.toMatchObject({ reason_code: 'lineage_unknown' });
  });

  it('refuses a wrong token, a stale revision and a wrong target without touching anything', async () => {
    const { worktree, lineage, request } = await approvedPassive();
    const before = readRecord(worktree, lineage);

    await expect(acknowledge(worktree, { ...request, token: 'f'.repeat(64) })).resolves.toEqual({
      kind: 'refused',
      reason: 'token_mismatch',
    });
    await expect(acknowledge(worktree, { ...request, expectedRevision: `sha256:${'0'.repeat(64)}` })).resolves.toEqual({
      kind: 'refused',
      reason: 'revision_stale',
    });
    await expect(acknowledge(worktree, { ...request, target: `sha256:${'0'.repeat(64)}` })).resolves.toEqual({
      kind: 'refused',
      reason: 'target_mismatch',
    });

    expect(readRecord(worktree, lineage)).toEqual(before);
    expect(existsSync(join(transactionsDir(worktree), 'terminal-consumption'))).toBe(false);
  });

  it('refuses a replay after the burn without creating anything', async () => {
    const { worktree, request } = await approvedPassive();
    await acknowledge(worktree, request);

    await expect(acknowledge(worktree, request)).resolves.toEqual({ kind: 'refused', reason: 'authority_absent' });
  });

  it('lets exactly one of two concurrent acknowledgements burn the authority', async () => {
    const { worktree, request } = await approvedPassive();

    const outcomes = await Promise.all([acknowledge(worktree, request), acknowledge(worktree, request)]);

    expect(outcomes.map((outcome) => (outcome.kind === 'acknowledged' ? 'burned' : outcome.reason)).sort()).toEqual([
      'authority_absent',
      'burned',
    ]);
  });
});

describe('acknowledge-approved corrected candidate reader', () => {
  const correctedWorktree = async () => {
    const worktree = newRepository();
    const repository = createRepositoryPorts({ fs: createNodeRepositoryFs() });
    write(worktree, 'src/a.ts', 'export const a = 2;\n');
    const reviewed = await freezeCurrentChanges(repository, { worktree });
    write(worktree, 'src/a.ts', 'export const a = 3;\n');
    const fixDiff = await freezeFixDiff(repository, { worktree, baseTree: reviewed.candidateTree });
    const current = await freezeCurrentChanges(repository, { worktree });
    const { corrected } = await createAcknowledgePorts({
      fs: createNodeRepositoryFs(),
      writer: createNodeExclusiveFileWriter(),
      env: {},
      homeDir: sandbox.makeTempDir('rdd-home-'),
      worktree,
      clock: { now: () => new Date('2026-12-06T10:00:00.000Z') },
    });
    return { worktree, corrected, reviewed, fixDiff, current };
  };

  it('answers the current-changes identity of the worktree that holds the corrected snapshot', async () => {
    const { worktree, corrected, reviewed, fixDiff, current } = await correctedWorktree();

    const identity = await corrected.currentIdentity({
      worktree,
      baseTree: reviewed.candidateTree,
      snapshot: fixDiff.identity,
    });

    expect(identity).toBe(current.identity);
    expect(identity).not.toBe(fixDiff.identity);
  });

  it('answers nothing when the worktree moved on after the correction', async () => {
    const { worktree, corrected, reviewed, fixDiff } = await correctedWorktree();
    write(worktree, 'src/a.ts', 'export const a = 4;\n');

    await expect(
      corrected.currentIdentity({ worktree, baseTree: reviewed.candidateTree, snapshot: fixDiff.identity }),
    ).resolves.toBeUndefined();
  });

  it('answers nothing when the worktree cannot be frozen', async () => {
    const { corrected, reviewed, fixDiff } = await correctedWorktree();

    await expect(
      corrected.currentIdentity({
        worktree: join(sandbox.makeTempDir('rdd-missing-'), 'absent'),
        baseTree: reviewed.candidateTree,
        snapshot: fixDiff.identity,
      }),
    ).resolves.toBeUndefined();
  });
});
