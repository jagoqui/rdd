import { SERVER_INSTRUCTIONS } from '#mcp-server/domain/server-instructions/server-instructions.constants.ts';

describe('SERVER_INSTRUCTIONS', () => {
  it('asks for an assess call before a code-mutating change is reported complete', () => {
    expect(SERVER_INSTRUCTIONS).toContain('review_assess');
    expect(SERVER_INSTRUCTIONS).toMatch(/before .*complete/iu);
  });

  it('routes only from the returned next_transition', () => {
    expect(SERVER_INSTRUCTIONS).toContain('next_transition');
  });

  it('points at the contract resource and the digest', () => {
    expect(SERVER_INSTRUCTIONS).toContain('rdd://contract/orchestrator');
    expect(SERVER_INSTRUCTIONS).toContain('--contract-digest');
  });

  it('marks the reviewer environment layer as user-trusted', () => {
    expect(SERVER_INSTRUCTIONS).toContain('RDD_REVIEWER_BASE_URL');
    expect(SERVER_INSTRUCTIONS).toMatch(/user-trusted/u);
  });

  it('stays short enough to sit in a system prompt', () => {
    expect(SERVER_INSTRUCTIONS.length).toBeLessThan(1500);
  });
});
