import { describeCapabilities } from '#review-capabilities/application/describe-capabilities/describe-capabilities.use-case.ts';
import type { CapabilitiesPorts } from '#review-capabilities/application/ports/capabilities-ports.port.ts';
import type { CapabilitiesDeclaration } from '#review-capabilities/domain/capabilities-declaration/capabilities-declaration.model.ts';

const declaration: CapabilitiesDeclaration = {
  packageName: 'rdd-mcp',
  packageVersion: '0.1.0',
  releaseChannel: 'stable',
  buildId: `sha256:${'a'.repeat(64)}`,
  executableSha256: `sha256:${'b'.repeat(64)}`,
  reviewerBackend: { id: 'llm-api', credentialConfigured: false },
  consentChannel: 'relay',
};

const setup = () => {
  const read = vi.fn(async () => declaration);
  const ports: CapabilitiesPorts = { declaration: { read } };
  return { ports, read };
};

describe('describeCapabilities', () => {
  it.each([{}, { contract: 'rdd.review-integration/v2' }])('describes this server for %j', async (request) => {
    const { ports, read } = setup();

    const outcome = await describeCapabilities(ports, request);

    expect(outcome).toMatchObject({
      kind: 'described',
      wire: {
        schema: 'rdd.review-integration.capabilities/v2.6',
        package: { name: 'rdd-mcp', version: '0.1.0', release_channel: 'stable' },
        reviewer_backends: [{ id: 'llm-api', credential: 'missing' }],
        consent_channel: 'relay',
      },
    });
    expect(read).toHaveBeenCalledOnce();
  });

  it('refuses another contract with a typed refusal before reading the declaration', async () => {
    const { ports, read } = setup();

    await expect(describeCapabilities(ports, { contract: 'rdd.review-integration/v1' })).resolves.toEqual({
      kind: 'refused',
      reason: 'contract_unsupported',
    });
    expect(read).not.toHaveBeenCalled();
  });
});
