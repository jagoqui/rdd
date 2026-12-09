import { newRepository } from '#__test__/compose-review.harness.ts';
import { bodyOf, callReview, connect } from '#__test__/compose-server.fixture.ts';

describe('a gateway session without an active connector', () => {
  it('reports workspace_unavailable in capabilities', async () => {
    const client = await connect(newRepository(), { connector: { isActive: async () => false } });
    const result = await callReview(client, ['capabilities', '--contract', 'rdd.review-integration/v2']);
    expect(result.isError).toBe(true);
    expect(bodyOf(result)).toMatchObject({ operation: 'review.capabilities', code: 'workspace_unavailable' });
  });

  it('reports it through the typed capabilities tool too', async () => {
    const client = await connect(newRepository(), { connector: { isActive: async () => false } });
    const result = await client.callTool({
      name: 'review_capabilities',
      arguments: { contract: 'rdd.review-integration/v2' },
    });
    expect(result.isError).toBe(true);
    expect(bodyOf(result)).toMatchObject({ code: 'workspace_unavailable' });
  });

  it('stops start before it reads the repository or writes any state', async () => {
    const worktree = newRepository();
    const client = await connect(worktree, { connector: { isActive: async () => false } });
    const result = await callReview(client, ['start', '--contract', 'rdd.review-integration/v2']);
    expect(result.isError).toBe(true);
    expect(bodyOf(result)).toMatchObject({ code: 'workspace_unavailable', mutation_outcome: 'not_started' });
  });

  it('answers capabilities normally once the connector is active', async () => {
    const client = await connect(newRepository(), { connector: { isActive: async () => true } });
    const result = await callReview(client, ['capabilities', '--contract', 'rdd.review-integration/v2']);
    expect(result.isError).toBeFalsy();
  });
});
