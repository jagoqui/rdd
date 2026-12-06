import { Ajv2020 } from 'ajv/dist/2020.js';

import { buildConsentEnvelope } from '#consent/domain/consent-envelope/build-consent-envelope/build-consent-envelope.ts';
import type { ConsentEnvelopeInput } from '#consent/domain/consent-envelope/consent-envelope.model.ts';
import schema from '#consent/domain/consent-envelope/rdd-review-integration-consent-v3.schema.json' with {
  type: 'json',
};

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);
const IDENTITY = `sha256:${'b'.repeat(64)}`;
const base: ConsentEnvelopeInput = {
  locale: 'en',
  localeFallback: false,
  risk: 'high',
  reasons: [
    { code: 'hot_path', path: 'src/auth.ts', detail: 'signal: auth' },
    { code: 'empty_content', path: 'a.bin' },
    { code: 'agent_escalation', detail: 'item 2 (Security): risky' },
  ],
  changedPaths: 3,
  changedLines: 120,
  startArguments: [
    { name: 'target', value: IDENTITY },
    {
      name: 'target-evidence',
      value: `v1:current-changes:${'1'.repeat(40)}:${'2'.repeat(40)}:sha256:${'c'.repeat(64)}`,
    },
    { name: 'projection', value: 'workspace' },
  ],
};
const envelope = buildConsentEnvelope(base);
const withOverride = (override: Record<string, unknown>): Record<string, unknown> => ({ ...envelope, ...override });
const check = (value: unknown): boolean => validate(value);

describe('rdd.review-integration.consent/v3 contract', () => {
  it.each([
    ['English high risk', base],
    ['Spanish medium risk', { ...base, locale: 'es', risk: 'medium' }],
    ['a locale fallback', { ...base, localeFallback: true }],
    ['no reasons', { ...base, reasons: [] }],
    ['an unknown reason code', { ...base, reasons: [{ code: 'future_code' }] }],
  ] as const)('validates the envelope for %s', (_, input) => {
    expect(check(buildConsentEnvelope(input)), JSON.stringify(validate.errors)).toBe(true);
  });

  it('validates the envelope after a JSON round trip', () => {
    expect(check(JSON.parse(JSON.stringify(envelope))), JSON.stringify(validate.errors)).toBe(true);
  });

  it.each([
    ['choices in the wrong order', { choices: [...envelope.choices].reverse() }],
    ['a third choice', { choices: [...envelope.choices, envelope.choices[0]] }],
    ['a single choice', { choices: [envelope.choices[0]] }],
    ['an unknown answer', { choices: [{ ...envelope.choices[0], answer: 'later' }, envelope.choices[1]] }],
    ['an extra property', { extra: true }],
    ['an extra property in a choice', { choices: [{ ...envelope.choices[0], note: 'x' }, envelope.choices[1]] }],
    [
      'an invocation without its consent argument',
      { choices: [{ ...envelope.choices[0], invocation: envelope.choices[1].invocation }, envelope.choices[1]] },
    ],
    [
      'an invocation of another operation',
      {
        choices: [
          { ...envelope.choices[0], invocation: { ...envelope.choices[0].invocation, operation: 'review.mode' } },
          envelope.choices[1],
        ],
      },
    ],
    [
      'an off path that does not disable',
      { off_path: { ...envelope.off_path, invocation: envelope.choices[0].invocation } },
    ],
    ['an unknown locale', { locale: 'fr' }],
    ['a false locale fallback', { locale_fallback: false }],
    ['a passive risk', { risk_level: 'passive' }],
    ['a negative count', { changed_lines: -1 }],
    ['an empty evidence phrase', { risk_evidence: [''] }],
    ['another schema', { schema: 'rdd.review-integration.consent/v2' }],
    ['a non blocking envelope', { blocking: false }],
  ])('rejects %s', (_, override) => {
    expect(check(withOverride(override))).toBe(false);
  });
});
