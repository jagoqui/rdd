import { toConsentForm } from '#mcp-server/domain/consent-form/to-consent-form/to-consent-form.ts';

const choice = (answer: string, extra: object = {}) => ({
  answer,
  label: `${answer} label`,
  effect: `${answer} effect`,
  invocation: {
    operation: 'review.start',
    command: 'x',
    arguments: [{ name: 'consent', value: answer, token: `--consent=${answer}` }],
  },
  ...extra,
});

const prompt = (overrides: object = {}) => ({
  action: 'consent_required',
  headline: 'Review this change?',
  reason: 'A source file changed.',
  value: 'An outside view.',
  risk_evidence: ['src/a.ts'],
  choices: [choice('granted'), choice('declined')],
  ...overrides,
});

describe('toConsentForm', () => {
  it('turns a consent envelope into a message and the two provider-issued commands', () => {
    expect(toConsentForm(prompt())).toEqual({
      message: [
        'Review this change?',
        'A source file changed.',
        'An outside view.',
        'src/a.ts',
        'granted label: granted effect',
        'declined label: declined effect',
      ].join('\n'),
      choices: [
        {
          answer: 'granted',
          label: 'granted label',
          effect: 'granted effect',
          command: ['review.start', '--consent=granted'],
        },
        {
          answer: 'declined',
          label: 'declined label',
          effect: 'declined effect',
          command: ['review.start', '--consent=declined'],
        },
      ],
    });
  });

  it.each([
    ['a closed start', { action: 'created' }],
    ['a missing headline', { headline: undefined }],
    ['a missing reason', { reason: undefined }],
    ['a missing value', { value: undefined }],
    ['no choices', { choices: [] }],
    ['a choice that is not an object', { choices: ['granted', choice('declined')] }],
    ['non-array evidence', { risk_evidence: 'src/a.ts' }],
    ['a single choice', { choices: [choice('granted')] }],
    ['three choices', { choices: [choice('granted'), choice('declined'), choice('granted')] }],
    ['an unknown answer', { choices: [choice('granted'), choice('maybe')] }],
    ['a choice without invocation', { choices: [choice('granted'), { answer: 'declined', label: 'l', effect: 'e' }] }],
    [
      'an invocation without tokens',
      {
        choices: [
          choice('granted'),
          choice('declined', { invocation: { operation: 'review.start', arguments: 'none' } }),
        ],
      },
    ],
    [
      'a non-object argument',
      {
        choices: [
          choice('granted'),
          choice('declined', { invocation: { operation: 'review.start', arguments: ['x'] } }),
        ],
      },
    ],
    [
      'a non-text token',
      {
        choices: [
          choice('granted'),
          choice('declined', { invocation: { operation: 'review.start', arguments: [{ token: 1 }] } }),
        ],
      },
    ],
  ])('is not a prompt to elicit for %s', (_name, overrides) => {
    expect(toConsentForm(prompt(overrides))).toBeUndefined();
  });

  it.each([['text'], [null], [42]])('is not a prompt to elicit for the body %j', (body) => {
    expect(toConsentForm(body)).toBeUndefined();
  });
});
