import { createHash } from 'node:crypto';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { assessCandidate } from '#assessment/application/assess-candidate/assess-candidate.use-case.ts';
import { createAssessmentPorts } from '#compose-assessment.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';
import { createGitSandbox } from '#testing/fixtures/git-sandbox/create-git-sandbox.fixture.ts';

const sandbox = createGitSandbox();

const write = (worktree: string, path: string, text: string): void => {
  mkdirSync(dirname(join(worktree, path)), { recursive: true });
  writeFileSync(join(worktree, path), text);
};

const newRepository = (): string => {
  const worktree = sandbox.initRepo(join(sandbox.makeTempDir('rdd-assess-'), 'repo'));
  write(worktree, 'src/a.ts', 'export const a = 1;\n');
  write(worktree, 'docs/readme.md', '# readme\n');
  sandbox.commitAll(worktree, 'initial');
  return worktree;
};

const assess = async (worktree: string, request: Parameters<typeof assessCandidate>[1] = {}) =>
  assessCandidate(await createAssessmentPorts(createNodeRepositoryFs(), worktree), request);

afterAll(() => sandbox.cleanup());

describe('assess against real git repositories', () => {
  it('classifies a documentation-only change as passive and never due', async () => {
    const worktree = newRepository();
    write(worktree, 'docs/readme.md', '# readme\nmore\n');

    await expect(assess(worktree)).resolves.toMatchObject({
      outcome: 'assessed',
      wire: { risk: 'passive', review_due: false, review_due_reason: 'passive', changed_paths: 1, changed_lines: 1 },
    });
  });

  it('classifies plain source as medium and counts the same lines as git', async () => {
    const worktree = newRepository();
    write(worktree, 'src/a.ts', 'export const a = 2;\nexport const b = 3;\n');
    const numstat = sandbox.git(worktree, ['diff', '--numstat', 'HEAD']).trim().split('\t');
    const gitLines = Number(numstat[0]) + Number(numstat[1]);

    await expect(assess(worktree)).resolves.toMatchObject({
      wire: { risk: 'medium', review_due: false, review_due_reason: 'under_budget', changed_lines: gitLines },
    });
  });

  it('is due with a preflight transition for an authentication path and for a dangerous sink', async () => {
    const worktree = newRepository();
    write(worktree, 'src/auth/login.ts', 'export const login = 1;\n');
    write(worktree, 'src/tls.go', 'cfg := tls.Config{InsecureSkipVerify: true}\n');
    sandbox.git(worktree, ['add', '-N', '.']);

    const result = await assess(worktree, { agent: 'claude-code' });

    expect(result).toMatchObject({
      wire: { risk: 'high', review_due: true, next_transition: { operation: 'review.status' } },
    });
    expect(result).toMatchObject({
      wire: { reasons: expect.arrayContaining([expect.objectContaining({ code: 'dangerous_sink' })]) },
    });
  });

  it('flags an executable-mode change as permissions evidence', async () => {
    const worktree = newRepository();
    write(worktree, 'src/a.ts', 'export const a = 1;\n');
    chmodSync(join(worktree, 'src/a.ts'), 0o755);

    await expect(assess(worktree)).resolves.toMatchObject({
      wire: { risk: 'high', reasons: [{ code: 'executable_mode', detail: 'signal: permissions' }] },
    });
  });

  it('raises a medium change to high with an escalation and refuses an invalid one', async () => {
    const worktree = newRepository();
    write(worktree, 'src/a.ts', 'export const a = 2;\n');

    await expect(
      assess(worktree, { escalateItem: 'security', escalateReason: 'touches a guard' }),
    ).resolves.toMatchObject({
      wire: { risk: 'high', review_due: true, escalation: { item: 2, id: 'security' } },
    });
    await expect(assess(worktree, { escalateItem: 2 })).resolves.toEqual({
      outcome: 'refused',
      reason: 'escalation_unpaired',
    });
  });
});

describe('assess against real git repositories: refusals and ranges', () => {
  it('refuses a repository without pending changes', async () => {
    await expect(assess(newRepository())).resolves.toEqual({ outcome: 'refused', reason: 'no_pending_changes' });
  });

  it('assesses a committed range with --base-ref and --committed-only, echoing the base ref', async () => {
    const worktree = newRepository();
    write(worktree, 'src/auth/login.ts', 'export const login = 1;\n');
    sandbox.commitAll(worktree, 'auth');

    const result = await assess(worktree, {
      baseRef: 'HEAD~1'.replace('HEAD~1', sandbox.git(worktree, ['rev-parse', 'HEAD~1']).trim()),
      committedOnly: true,
    });

    expect(result).toMatchObject({
      wire: {
        risk: 'high',
        candidate: { kind: 'base-diff' },
        next_transition: { command: expect.stringContaining('--committed-only=true') },
      },
    });
  });

  it('resolves a branch name as base ref and demands --committed-only on a dirty tree', async () => {
    const worktree = newRepository();
    sandbox.git(worktree, ['branch', 'start']);
    write(worktree, 'src/b.ts', 'export const b = 1;\n');
    sandbox.commitAll(worktree, 'b');

    await expect(assess(worktree, { baseRef: 'start', committedOnly: true })).resolves.toMatchObject({
      wire: { candidate: { kind: 'base-diff', base_ref: 'start' } },
    });
    write(worktree, 'src/b.ts', 'export const b = 2;\n');
    await expect(assess(worktree, { baseRef: 'start' })).resolves.toEqual({
      outcome: 'refused',
      reason: 'worktree_dirty_without_committed_only',
    });
    await expect(assess(worktree, { baseRef: 'no-such-ref', committedOnly: true })).resolves.toEqual({
      outcome: 'refused',
      reason: 'base_ref_unresolvable',
    });
  });
});

describe('candidate source path digest', () => {
  const PATHS_DIGEST = /^sha256:[0-9a-f]{64}$/u;

  it('resolves a path digest for the current changes and for a committed range', async () => {
    const worktree = newRepository();
    write(worktree, 'src/a.ts', 'export const a = 2;\n');
    const ports = await createAssessmentPorts(createNodeRepositoryFs(), worktree);
    const baseRef = sandbox.git(worktree, ['rev-parse', 'HEAD']).trim();

    await expect(ports.candidates.resolve({ committedOnly: false })).resolves.toMatchObject({
      kind: 'resolved',
      candidate: { pathsDigest: expect.stringMatching(PATHS_DIGEST) },
    });
    sandbox.commitAll(worktree, 'second');
    await expect(ports.candidates.resolve({ baseRef, committedOnly: true })).resolves.toMatchObject({
      kind: 'resolved',
      candidate: { kind: 'base-diff', pathsDigest: expect.stringMatching(PATHS_DIGEST) },
    });
  });
});

describe('assess with a terminal consumption fact', () => {
  it('reports already_reviewed once the burn left its fact and removed the lineage', async () => {
    const worktree = newRepository();
    write(worktree, 'src/auth/login.ts', 'export const login = 1;\n');
    sandbox.git(worktree, ['add', '-N', '.']);
    const ports = await createAssessmentPorts(createNodeRepositoryFs(), worktree);
    const resolution = await ports.candidates.resolve({ committedOnly: false });
    const root = sandbox.git(worktree, ['rev-parse', '--show-toplevel']).trim();
    const repository = `sha256:${createHash('sha256').update(root).digest('hex')}`;
    const identity = resolution.kind === 'resolved' ? resolution.candidate.identity : '';
    const key = createHash('sha256').update(`${repository}\n${identity}`).digest('hex');
    const factDir = join(sandbox.gitCommonDir(worktree), 'rdd', 'review-transactions', 'terminal-consumption', 'v1');
    write(
      factDir,
      `${key}.json`,
      JSON.stringify({
        schema: 'rdd.review-terminal-consumption/v1',
        repository,
        target: identity,
        lineage: 'burned-one',
      }),
    );

    await expect(assessCandidate(ports, {})).resolves.toMatchObject({
      assessment: {
        risk: 'high',
        reviewDue: false,
        reviewDueReason: 'already_reviewed',
        candidate: { consumed: true },
      },
    });
  });
});
