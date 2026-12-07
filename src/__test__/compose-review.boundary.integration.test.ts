import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import {
  acknowledge,
  argumentValue,
  bound,
  newRepository,
  preflight,
  sandbox,
  start,
  stringField,
  transactionsDir,
  write,
} from '#__test__/compose-review.harness.ts';
import { assessCandidate } from '#assessment/application/assess-candidate/assess-candidate.use-case.ts';
import { createAssessmentPorts } from '#compose-assessment.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';

afterAll(() => sandbox.cleanup());

const docs = (worktree: string, text: string): void => write(worktree, 'docs/readme.md', `# readme\n${text}\n`);
const headOf = (worktree: string): string => sandbox.git(worktree, ['rev-parse', 'HEAD']).trim();
const treeOf = (worktree: string, rev: string): string => sandbox.git(worktree, ['rev-parse', `${rev}^{tree}`]).trim();

const commitDocs = (worktree: string, text: string): string => {
  docs(worktree, text);
  sandbox.commitAll(worktree, text);
  return headOf(worktree);
};

// START of a passive committed range closes approved with a token; acknowledging it burns the authority.
const closeRange = async (worktree: string, baseRef: string) => {
  const closed = await start(worktree, { baseRef, committedOnly: true });
  const pending = await bound(worktree, { lineage: stringField(closed, 'lineage_id') });
  return {
    closed,
    burn: () =>
      acknowledge(worktree, {
        lineage: argumentValue(pending, 'lineage'),
        target: argumentValue(pending, 'target'),
        expectedRevision: argumentValue(pending, 'expected-revision'),
        token: argumentValue(pending, 'token'),
      }),
  };
};

const burnRange = async (worktree: string, baseRef: string): Promise<void> => {
  const { burn } = await closeRange(worktree, baseRef);
  await expect(burn()).resolves.toMatchObject({ kind: 'acknowledged' });
};

const liveLineages = (worktree: string): ReadonlyArray<string> => {
  const dir = join(transactionsDir(worktree), 'v2');
  return existsSync(dir) ? readdirSync(dir) : [];
};

const assess = async (worktree: string, baseRef: string) =>
  assessCandidate(await createAssessmentPorts(createNodeRepositoryFs(), worktree), { baseRef, committedOnly: true });

describe('acknowledged predecessor passive delta over a real repository', () => {
  it('stops STATUS and START for a passive commit added after a burned committed range', async () => {
    const worktree = newRepository();
    const base = headOf(worktree);
    commitDocs(worktree, 'one');
    await burnRange(worktree, base);
    commitDocs(worktree, 'two');

    await expect(preflight(worktree, { baseRef: base, committedOnly: true })).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'acknowledged_predecessor_passive_delta',
      target: { kind: 'base-diff', base_ref: base },
    });
    await expect(start(worktree, { baseRef: base, committedOnly: true })).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'acknowledged_predecessor_passive_delta',
    });
    expect(liveLineages(worktree)).toEqual([]);
  });

  it('offers the full explicit range when the commit added after the burn is not passive', async () => {
    const worktree = newRepository();
    const base = headOf(worktree);
    commitDocs(worktree, 'one');
    await burnRange(worktree, base);
    write(worktree, 'src/a.ts', 'export const a = 2;\n');
    sandbox.commitAll(worktree, 'source');

    await expect(preflight(worktree, { baseRef: base, committedOnly: true })).resolves.toMatchObject({
      action: 'execute',
      target: { kind: 'base-diff', base_ref: base },
    });
    await expect(start(worktree, { baseRef: base, committedOnly: true, consent: 'granted' })).resolves.toMatchObject({
      action: 'created',
      target: { kind: 'base-diff', base_ref: base },
    });
  });

  it('lets a live lineage for the same worktree and target win over the stop', async () => {
    const worktree = newRepository();
    const base = headOf(worktree);
    commitDocs(worktree, 'one');
    const first = await closeRange(worktree, base);
    commitDocs(worktree, 'two');
    const second = await start(worktree, { baseRef: base, committedOnly: true });
    await expect(first.burn()).resolves.toMatchObject({ kind: 'acknowledged' });

    await expect(preflight(worktree, { baseRef: base, committedOnly: true })).resolves.toMatchObject({
      action: 'execute',
    });
    await expect(start(worktree, { baseRef: base, committedOnly: true })).resolves.toMatchObject({
      action: 'closed',
      lineage_id: stringField(second, 'lineage_id'),
    });
  });

  it('is unchanged for a dirty worktree and for a range that is not committed-only', async () => {
    const worktree = newRepository();
    const base = headOf(worktree);
    commitDocs(worktree, 'one');
    await burnRange(worktree, base);
    commitDocs(worktree, 'two');

    await expect(preflight(worktree, { baseRef: base })).resolves.toMatchObject({
      action: 'execute',
      target: { kind: 'base-diff' },
    });
    docs(worktree, 'dirty');
    await expect(preflight(worktree, { baseRef: base })).resolves.toMatchObject({
      action: 'refused',
      reason_code: 'worktree_dirty_without_committed_only',
    });
  });
});

describe('acknowledged boundary that reaches HEAD over a real repository', () => {
  const emptyCommitAfterTwoBurns = async () => {
    const worktree = newRepository();
    const base = headOf(worktree);
    const first = commitDocs(worktree, 'one');
    await burnRange(worktree, base);
    commitDocs(worktree, 'two');
    await burnRange(worktree, first);
    sandbox.commitAll(worktree, 'empty');
    return { worktree, base };
  };

  it('stops STATUS and START once every commit after the chained boundary was empty', async () => {
    const { worktree, base } = await emptyCommitAfterTwoBurns();

    await expect(preflight(worktree, { baseRef: base, committedOnly: true })).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'acknowledged_boundary_reaches_head',
      target: { kind: 'base-diff', base_ref: base },
    });
    await expect(start(worktree, { baseRef: base, committedOnly: true })).resolves.toMatchObject({
      action: 'stop',
      reason_code: 'acknowledged_boundary_reaches_head',
    });
  });

  it('reports a passive-delta range as already reviewed and a boundary at HEAD as not due', async () => {
    const worktree = newRepository();
    const base = headOf(worktree);
    const first = commitDocs(worktree, 'one');
    await burnRange(worktree, base);
    commitDocs(worktree, 'two');

    await expect(assess(worktree, base)).resolves.toMatchObject({
      assessment: { candidate: { consumed: false } },
      wire: { review_due: false, review_due_reason: 'already_reviewed' },
    });

    await burnRange(worktree, first);
    sandbox.commitAll(worktree, 'empty');

    await expect(assess(worktree, base)).resolves.toMatchObject({
      assessment: { candidate: { consumed: false } },
      wire: { review_due: false, review_due_reason: 'passive' },
    });
  });
});

describe('the base-diff identity re-derived by the boundary walk', () => {
  it('equals the identity START froze, so the burned range is found again', async () => {
    const worktree = newRepository();
    const base = headOf(worktree);
    const head = commitDocs(worktree, 'one');
    await burnRange(worktree, base);
    const { history } = await createAssessmentPorts(createNodeRepositoryFs(), worktree);
    const range = { baseTree: treeOf(worktree, base), candidateTree: treeOf(worktree, head) };

    await expect(history.isRangeConsumed({ ...range, paths: ['docs/readme.md'] })).resolves.toBe(true);
    await expect(history.isRangeConsumed({ ...range, paths: ['src/a.ts'] })).resolves.toBe(false);
  });

  it('lists no ancestors for a repository without commits', async () => {
    const worktree = sandbox.initRepo(join(sandbox.makeTempDir('rdd-unborn-'), 'repo'));
    const { history } = await createAssessmentPorts(createNodeRepositoryFs(), worktree);

    await expect(history.ancestorTrees(64)).resolves.toEqual([]);
  });

  it('lists the first-parent ancestors of HEAD newest first within the window', async () => {
    const worktree = newRepository();
    const initial = headOf(worktree);
    const first = commitDocs(worktree, 'one');
    commitDocs(worktree, 'two');
    const { history } = await createAssessmentPorts(createNodeRepositoryFs(), worktree);

    await expect(history.ancestorTrees(64)).resolves.toEqual([treeOf(worktree, first), treeOf(worktree, initial)]);
    await expect(history.ancestorTrees(1)).resolves.toEqual([treeOf(worktree, first)]);
  });
});
