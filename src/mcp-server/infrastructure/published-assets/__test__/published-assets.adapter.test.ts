import { loadPublishedAssets } from '#mcp-server/infrastructure/published-assets/published-assets.adapter.ts';

const FOREIGN_NAMES = /claude|codex|opencode|sinergia|copilot|--cwd|\{\{|\.agents|rdd sync|rdd review /iu;

describe('loadPublishedAssets', () => {
  it('bundles the orchestrator contract with the single command form', () => {
    const { orchestrator } = loadPublishedAssets();

    expect(orchestrator).toMatch(/^# Review Orchestration Contract/u);
    expect(orchestrator).toContain('rdd.review status');
    expect(orchestrator).toContain('--contract=rdd.review-integration/v2');
  });

  it('bundles both variants of the verification gate', () => {
    const { verificationGate } = loadPublishedAssets();

    expect(verificationGate).toContain('## RDD variant');
    expect(verificationGate).toContain('## ODD-only variant');
  });

  it('carries no identifier of another project or host', () => {
    const { orchestrator, verificationGate } = loadPublishedAssets();

    expect(orchestrator).not.toMatch(FOREIGN_NAMES);
    expect(verificationGate).not.toMatch(FOREIGN_NAMES);
  });
});
