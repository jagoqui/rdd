import { Ajv2020 } from 'ajv/dist/2020.js';
import type { CapabilitiesDeclaration } from '#review-capabilities/domain/capabilities-declaration/capabilities-declaration.model.ts';
import { buildCapabilities } from '#review-capabilities/domain/capabilities-wire/build-capabilities/build-capabilities.ts';
import schema from '#review-capabilities/domain/capabilities-wire/rdd-review-capabilities-v2.6.schema.json' with {
  type: 'json',
};

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);

const declaration: CapabilitiesDeclaration = {
  packageName: 'rdd-mcp',
  packageVersion: '0.1.0',
  releaseChannel: 'prerelease',
  buildId: `sha256:${'a'.repeat(64)}`,
  executableSha256: `sha256:${'b'.repeat(64)}`,
  reviewerBackend: { id: 'llm-api', credentialConfigured: true },
  consentChannel: 'relay',
};

const featureNamed = (name: string) => {
  const { mandatory, optional } = buildCapabilities(declaration).features;
  return [...mandatory, ...optional].find((feature) => feature.name === name);
};

describe('buildCapabilities', () => {
  it('produces an advertisement the published v2.6 schema accepts', () => {
    const wire = buildCapabilities(declaration);

    expect(validate(wire), JSON.stringify(validate.errors)).toBe(true);
    expect(wire.schema).toBe('rdd.review-integration.capabilities/v2.6');
    expect(wire.contract).toBe('rdd.review-integration/v2');
    expect(wire.protocol).toEqual({ major: 2, minor: 6 });
  });

  it('announces the supported contracts as an optional field the schema accepts', () => {
    const wire = buildCapabilities(declaration);

    expect(wire.supported_contracts).toEqual(['rdd.review-integration/v2']);
    const { supported_contracts: _supported, ...base } = wire;
    expect(validate(base), JSON.stringify(validate.errors)).toBe(true);
  });

  it('is still valid without the reviewer additions, which are optional fields', () => {
    const { reviewer_backends: _backends, consent_channel: _channel, ...base } = buildCapabilities(declaration);

    expect(validate(base), JSON.stringify(validate.errors)).toBe(true);
  });

  it('carries the package, build and executable identity it was given', () => {
    const wire = buildCapabilities(declaration);

    expect(wire.package).toEqual({ name: 'rdd-mcp', version: '0.1.0', release_channel: 'prerelease' });
    expect(wire.build).toEqual({ id: declaration.buildId });
    expect(wire.executable).toEqual({
      sha256: declaration.executableSha256,
      evidence: 'self-reported',
      verification: 'compare-with-published-manifest',
    });
  });

  it('announces the compact v2 mode only, with no legacy window', () => {
    const { compatibility, features } = buildCapabilities(declaration);

    expect(compatibility.modes).toEqual(['compact-v2']);
    expect(compatibility).not.toHaveProperty('legacy_window');
    expect(features.mandatory.map((feature) => feature.name)).not.toContain('legacy_v1_target_scoped_read_only');
  });
});

describe('buildCapabilities features and reviewer declaration', () => {
  it('advertises the START lens selection, escalation and STATUS preflight, and not the request context', () => {
    expect(featureNamed('start_lens_selection')).toEqual({
      name: 'start_lens_selection',
      supported: true,
      requires: ['start_options_preflight'],
    });
    expect(featureNamed('start_agent_escalation')?.supported).toBe(true);
    expect(featureNamed('start_options_preflight')?.supported).toBe(true);
    expect(featureNamed('start_request_context')?.supported).toBe(false);
  });

  it('never marks a feature supported while one it requires is unsupported or unlisted', () => {
    const { mandatory, optional } = buildCapabilities(declaration).features;
    const supported = new Set([...mandatory, ...optional].filter((f) => f.supported).map((f) => f.name));

    for (const feature of [...mandatory, ...optional].filter((f) => f.supported)) {
      expect(
        feature.requires.filter((required) => !supported.has(required)),
        feature.name,
      ).toEqual([]);
    }
  });

  it('declares the llm-api reviewer backend with no sampling, roots or elicitation required', () => {
    expect(buildCapabilities(declaration).reviewer_backends).toEqual([
      {
        id: 'llm-api',
        credential: 'configured',
        sampling_required: false,
        roots_required: false,
        elicitation_required: false,
      },
    ]);
  });

  it('reports a missing credential without a secret and still validates', () => {
    const wire = buildCapabilities({
      ...declaration,
      reviewerBackend: { id: 'llm-api', credentialConfigured: false },
    });

    expect(wire.reviewer_backends[0]?.credential).toBe('missing');
    expect(validate(wire), JSON.stringify(validate.errors)).toBe(true);
  });

  it.each(['relay', 'elicitation'] as const)('names the %s consent channel', (consentChannel) => {
    const wire = buildCapabilities({ ...declaration, consentChannel });

    expect(wire.consent_channel).toBe(consentChannel);
    expect(validate(wire), JSON.stringify(validate.errors)).toBe(true);
  });

  it('lists the operations this server implements, its gates and both projections', () => {
    const wire = buildCapabilities(declaration);

    expect(wire.operations).toEqual([
      'review.capabilities',
      'review.repair',
      'review.start',
      'review.status',
      'review.validate',
    ]);
    expect(wire.gates).toEqual(['post-apply', 'pre-commit', 'pre-push', 'pre-pr', 'release']);
    expect(wire.projections).toEqual(['staged', 'workspace']);
  });

  it('rejects an advertisement that drifts from the schema', () => {
    const wire = buildCapabilities(declaration);

    expect(validate({ ...wire, protocol: { major: 2, minor: 5 } })).toBe(false);
    expect(validate({ ...wire, compatibility: { ...wire.compatibility, legacy_window: {} } })).toBe(false);
  });
});
