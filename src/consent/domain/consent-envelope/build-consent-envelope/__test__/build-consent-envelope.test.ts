import { buildConsentEnvelope } from '#consent/domain/consent-envelope/build-consent-envelope/build-consent-envelope.ts';
import { classifyReasonCategory } from '#consent/domain/consent-envelope/classify-reason-category/classify-reason-category.ts';
import { CONSENT_CATALOG_EN } from '#consent/domain/consent-envelope/consent-catalog/consent-catalog-en.constants.ts';
import { CONSENT_CATALOG_ES } from '#consent/domain/consent-envelope/consent-catalog/consent-catalog-es.constants.ts';
import type { ConsentEnvelopeInput } from '#consent/domain/consent-envelope/consent-envelope.model.ts';
import { renderRiskEvidence } from '#consent/domain/consent-envelope/render-risk-evidence/render-risk-evidence.ts';

vi.mock('#consent/domain/consent-envelope/classify-reason-category/classify-reason-category.ts');
vi.mock('#consent/domain/consent-envelope/render-risk-evidence/render-risk-evidence.ts');

const IDENTITY = `sha256:${'a'.repeat(64)}`;
const input: ConsentEnvelopeInput = {
  locale: 'en',
  localeFallback: false,
  risk: 'high',
  reasons: [{ code: 'shell_source', path: 'scripts/deploy.sh' }],
  changedPaths: 3,
  changedLines: 42,
  startArguments: [
    { name: 'target', value: IDENTITY },
    { name: 'projection', value: 'workspace' },
  ],
};

describe('buildConsentEnvelope', () => {
  beforeEach(() => {
    vi.mocked(classifyReasonCategory).mockReturnValue('execution');
    vi.mocked(renderRiskEvidence).mockReturnValue(['shell scripting in scripts/deploy.sh']);
  });

  it('builds the English envelope with the fixed contract constants and the counts', () => {
    const envelope = buildConsentEnvelope(input);

    expect(envelope).toMatchObject({
      schema: 'rdd.review-integration.consent/v3',
      contract: 'rdd.review-integration/v2',
      operation: 'review.start',
      action: 'consent_required',
      blocking: true,
      locale: 'en',
      risk_level: 'high',
      changed_paths: 3,
      changed_lines: 42,
      headline: CONSENT_CATALOG_EN.headline,
      value: CONSENT_CATALOG_EN.value,
      reason: CONSENT_CATALOG_EN.reasons.execution,
      risk_evidence: ['shell scripting in scripts/deploy.sh'],
    });
    expect(envelope).not.toHaveProperty('locale_fallback');
  });

  it('delegates the reason category and the evidence to the sibling units', () => {
    buildConsentEnvelope({ ...input, risk: 'medium' });

    expect(classifyReasonCategory).toHaveBeenCalledWith(input.reasons);
    expect(renderRiskEvidence).toHaveBeenCalledWith('medium', input.reasons, CONSENT_CATALOG_EN);
  });
});

describe('buildConsentEnvelope choices and locales', () => {
  beforeEach(() => {
    vi.mocked(classifyReasonCategory).mockReturnValue('execution');
    vi.mocked(renderRiskEvidence).mockReturnValue(['shell scripting in scripts/deploy.sh']);
  });

  it('offers granted then declined with the consent argument appended to the START arguments', () => {
    const [granted, declined] = buildConsentEnvelope(input).choices;
    const base = `review.start --target=${IDENTITY} --projection=workspace`;

    expect(granted).toEqual({
      answer: 'granted',
      label: 'Review this change',
      effect: CONSENT_CATALOG_EN.granted.effect,
      invocation: {
        operation: 'review.start',
        command: `${base} --consent=granted`,
        arguments: [
          { name: 'target', value: IDENTITY, token: `--target=${IDENTITY}` },
          { name: 'projection', value: 'workspace', token: '--projection=workspace' },
          { name: 'consent', value: 'granted', token: '--consent=granted' },
        ],
      },
    });
    expect(declined.answer).toBe('declined');
    expect(declined.label).toBe('Skip this time');
    expect(declined.invocation.command).toBe(`${base} --consent=declined`);
    expect(declined.invocation.arguments.at(-1)).toEqual({
      name: 'consent',
      value: 'declined',
      token: '--consent=declined',
    });
  });

  it('points the off path at the clone-scope mode disable transition', () => {
    const { off_path: offPath } = buildConsentEnvelope(input);

    expect(offPath.invocation).toEqual({
      operation: 'review.mode',
      command: 'review.mode --action=disable --scope=clone',
      arguments: [
        { name: 'action', value: 'disable', token: '--action=disable' },
        { name: 'scope', value: 'clone', token: '--scope=clone' },
      ],
    });
    expect(offPath.note).toBe("To turn reviews off for good, run 'review.mode --action=disable --scope=clone'.");
  });

  it('renders the Spanish catalog for the es locale', () => {
    const envelope = buildConsentEnvelope({ ...input, locale: 'es' });

    expect(envelope.locale).toBe('es');
    expect(envelope.headline).toBe(CONSENT_CATALOG_ES.headline);
    expect(envelope.choices.map(({ label }) => label)).toEqual(['Revisar este cambio', 'Omitir esta vez']);
    expect(envelope.off_path.note).toContain('review.mode --action=disable --scope=clone');
    expect(renderRiskEvidence).toHaveBeenCalledWith('high', input.reasons, CONSENT_CATALOG_ES);
  });

  it('flags the locale fallback only when it happened', () => {
    expect(buildConsentEnvelope({ ...input, localeFallback: true })).toMatchObject({
      locale: 'en',
      locale_fallback: true,
    });
    expect(buildConsentEnvelope({ ...input, localeFallback: false })).not.toHaveProperty('locale_fallback');
  });
});
