import { guardContractDigest } from '#compose-server-contract-digest.ts';
import type { VerbResult } from '#review-command/application/ports/verb-handlers.port.ts';

const DIGEST = `sha256:${'a'.repeat(64)}`;
const STALE = `sha256:${'b'.repeat(64)}`;
const INNER: VerbResult = { isError: false, body: { inner: true } };

const guarded = () => {
  const inner = vi.fn().mockResolvedValue(INNER);
  return { inner, run: guardContractDigest(inner, DIGEST) };
};

describe('guardContractDigest', () => {
  it.each([
    ['status', 'review.status'],
    ['start', 'review.start'],
    ['review.status', 'review.status'],
  ])('stops %s on a digest that is not the published one', async (verb, operation) => {
    const { inner, run } = guarded();

    const result = await run([verb, `--contract-digest=${STALE}`]);

    expect(inner).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      isError: true,
      body: {
        schema: 'rdd.review-integration.failure/v2',
        operation,
        code: 'managed_assets_outdated',
        mutation_outcome: 'not_started',
        continuation: { operation: 'read_resource', uri: 'rdd://contract/orchestrator' },
      },
    });
  });

  it('stops the two-token form as well', async () => {
    const { inner, run } = guarded();

    const result = await run(['status', '--contract-digest', STALE]);

    expect(inner).not.toHaveBeenCalled();
    expect(result.isError).toBe(true);
  });

  it('lets a matching digest through unchanged', async () => {
    const { inner, run } = guarded();
    const command = ['status', `--contract-digest=${DIGEST}`, '--next-transition'];

    expect(await run(command)).toBe(INNER);
    expect(inner).toHaveBeenCalledWith(command);
  });

  it.each([['status', '--next-transition'], ['start'], ['assess'], ['schema', '--name=x']].map((command) => [command]))(
    'changes nothing when %j carries no digest',
    async (command) => {
      const { inner, run } = guarded();

      expect(await run(command)).toBe(INNER);
      expect(inner).toHaveBeenCalledWith(command);
    },
  );

  it.each([[[]], [['status', '--cwd=/x', `--contract-digest=${STALE}`]], [['verb-unknown']]])(
    'leaves the rejection of %j to the command runner',
    async (command) => {
      const { inner, run } = guarded();

      expect(await run(command)).toBe(INNER);
      expect(inner).toHaveBeenCalledWith(command);
    },
  );
});
