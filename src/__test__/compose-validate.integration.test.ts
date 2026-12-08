import { disableClone, newRepository, sandbox } from '#__test__/compose-review.harness.ts';
import { createValidatePorts } from '#compose-validate.ts';
import { validateGate } from '#review-validate/application/validate-gate/validate-gate.use-case.ts';
import { createNodeExclusiveFileWriter } from '#shared/infrastructure/node-exclusive-file-writer/node-exclusive-file-writer.adapter.ts';
import { createNodeRepositoryFs } from '#shared/infrastructure/node-repository-fs/node-repository-fs.adapter.ts';

afterAll(() => sandbox.cleanup());

const validateIn = async (worktree: string) =>
  validateGate(
    await createValidatePorts({
      fs: createNodeRepositoryFs(),
      writer: createNodeExclusiveFileWriter(),
      env: {},
      homeDir: sandbox.makeTempDir('rdd-home-'),
      worktree,
      clock: { now: () => new Date('2026-12-06T10:00:00.000Z') },
    }),
    'pre-push',
  );

describe('validate over a real repository', () => {
  it('reports unmanaged delivery and flips to disabled/unmanaged once the clone switch is off', async () => {
    const worktree = newRepository();

    await expect(validateIn(worktree)).resolves.toMatchObject({ wire: { delivery: 'unmanaged', allowed: false } });
    await disableClone(worktree);
    await expect(validateIn(worktree)).resolves.toMatchObject({
      wire: { delivery: 'disabled/unmanaged', allowed: false },
    });
  });
});
