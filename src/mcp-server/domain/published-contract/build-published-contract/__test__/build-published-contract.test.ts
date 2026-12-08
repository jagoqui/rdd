import { createHash } from 'node:crypto';

import { buildPublishedContract } from '#mcp-server/domain/published-contract/build-published-contract/build-published-contract.ts';

const assets = { orchestrator: '# Orchestrator\n', verificationGate: '# Gate\n' };

describe('buildPublishedContract', () => {
  it('digests the published asset bytes in a fixed order', () => {
    const expected = createHash('sha256').update('# Orchestrator\n\0# Gate\n\0').digest('hex');

    expect(buildPublishedContract(assets).digest).toBe(`sha256:${expected}`);
  });

  it('changes the digest when any asset changes', () => {
    const { digest } = buildPublishedContract(assets);

    expect(buildPublishedContract({ ...assets, verificationGate: '# Other\n' }).digest).not.toBe(digest);
    expect(buildPublishedContract({ ...assets, orchestrator: '# Other\n' }).digest).not.toBe(digest);
  });

  it('does not let the boundary between two assets move', () => {
    expect(buildPublishedContract({ orchestrator: 'ab', verificationGate: 'c' }).digest).not.toBe(
      buildPublishedContract({ orchestrator: 'a', verificationGate: 'bc' }).digest,
    );
  });

  it('writes the digest on the first line of each contract text', () => {
    const contract = buildPublishedContract(assets);

    expect(contract.orchestrator).toBe(`rdd-assets-digest: ${contract.digest}\n\n# Orchestrator\n`);
    expect(contract.verificationGate).toBe(`rdd-assets-digest: ${contract.digest}\n\n# Gate\n`);
  });
});
