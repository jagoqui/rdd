import { Ajv2020 } from 'ajv/dist/2020.js';
import {
  CAUSAL_DISPOSITION_KEY,
  EVIDENCE_CLASS_KEY,
  PROOF_REFS_KEY,
  SUBJECT_HASH_KEY,
} from '#review-capture/domain/lens-result/lens-result.constants.ts';
import { parseLensResult } from '#review-capture/domain/lens-result/parse-lens-result/parse-lens-result.ts';
import schema from '#review-capture/domain/lens-result/rdd-review-lens-result.schema.json' with { type: 'json' };

const validate = new Ajv2020({ strict: true, allErrors: true }).compile(schema);
const HASH = `sha256:${'a'.repeat(64)}`;

const completed = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  inspection: { status: 'completed', paths: ['internal/a.go', 'internal/b.go'] },
  findings: [],
  evidence: ['inspected both paths'],
  ...overrides,
});
const finding = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'R3-001',
  location: 'internal/a.go:7',
  severity: 'WARNING',
  claim: 'the candidate loses the retry error',
  [PROOF_REFS_KEY]: ['diff: internal/a.go:7'],
  ...overrides,
});
const severe = (overrides: Record<string, unknown> = {}) =>
  finding({
    severity: 'BLOCKER',
    [EVIDENCE_CLASS_KEY]: 'deterministic',
    [CAUSAL_DISPOSITION_KEY]: 'introduced',
    ...overrides,
  });
const without = (value: Record<string, unknown>, key: string): Record<string, unknown> =>
  Object.fromEntries(Object.entries(value).filter(([name]) => name !== key));

const VALID: ReadonlyArray<readonly [string, Record<string, unknown>]> = [
  ['an empty clean review', completed()],
  ['the schema examples', completed({ inspection: { status: 'completed', paths: ['internal/example.go'] } })],
  ['a finding without an id', completed({ findings: [without(finding(), 'id')] })],
  ['a finding with a line range', completed({ findings: [finding({ location: 'internal/a.go:7-9' })] })],
  ['a severe finding with its classification', completed({ findings: [severe()] })],
  ['a CRITICAL finding with its classification', completed({ findings: [severe({ severity: 'CRITICAL' })] })],
  ['a SUGGESTION without classification', completed({ findings: [finding({ severity: 'SUGGESTION' })] })],
  ['the subject hash and lens echoes', completed({ [SUBJECT_HASH_KEY]: HASH, lens: 'review-reliability' })],
  ['the bare lens echo', completed({ lens: 'reliability' })],
  [
    'an incomplete inspection with its reason',
    completed({ inspection: { status: 'incomplete', paths: [], reason: 'timed out' } }),
  ],
  ['every typed status', completed({ inspection: { status: 'binding_mismatch', paths: [] } })],
  [
    'evidence that mentions a placeholder word inside a sentence',
    completed({ evidence: ['none of the paths changed behaviour'] }),
  ],
];

const INVALID: ReadonlyArray<readonly [string, Record<string, unknown>]> = [
  ['an unknown top level key', completed({ extra: 1 })],
  ['a missing inspection', without(completed(), 'inspection')],
  ['a missing findings array', without(completed(), 'findings')],
  ['a missing evidence array', without(completed(), 'evidence')],
  ['empty evidence', completed({ evidence: [] })],
  ['placeholder evidence', completed({ evidence: ['N/A'] })],
  ['blank evidence', completed({ evidence: ['   '] })],
  ['an unknown inspection key', completed({ inspection: { status: 'completed', paths: [], extra: 1 } })],
  ['the legacy unavailable status', completed({ inspection: { status: 'unavailable', paths: [], reason: 'x' } })],
  ['an inspection without paths', completed({ inspection: { status: 'completed' } })],
  ['duplicate inspection paths', completed({ inspection: { status: 'completed', paths: ['a.go', 'a.go'] } })],
  ['an empty inspection path', completed({ inspection: { status: 'completed', paths: [''] } })],
  ['an empty reason', completed({ inspection: { status: 'incomplete', paths: [], reason: '' } })],
  ['an unknown finding key', completed({ findings: [finding({ lens: 'reliability' })] })],
  ['a finding with a lowercase severity', completed({ findings: [finding({ severity: 'blocker' })] })],
  ['a severe finding without evidence class', completed({ findings: [without(severe(), 'evidence_class')] })],
  ['a severe finding without causal disposition', completed({ findings: [without(severe(), 'causal_disposition')] })],
  ['an id with another prefix family', completed({ findings: [finding({ id: 'X1-001' })] })],
  ['an id with a non ascii tail', completed({ findings: [finding({ id: 'R3-é' })] })],
  ['an id that is empty', completed({ findings: [finding({ id: '' })] })],
  ['a location without a line', completed({ findings: [finding({ location: 'internal/a.go' })] })],
  ['a location with line zero', completed({ findings: [finding({ location: 'internal/a.go:0' })] })],
  ['a blank claim', completed({ findings: [finding({ claim: ' ' })] })],
  ['no proof refs', completed({ findings: [finding({ [PROOF_REFS_KEY]: [] })] })],
  ['a placeholder proof ref', completed({ findings: [finding({ [PROOF_REFS_KEY]: ['TBD'] })] })],
  ['an unsupported evidence class', completed({ findings: [finding({ [EVIDENCE_CLASS_KEY]: 'maybe' })] })],
  ['an unsupported causal disposition', completed({ findings: [finding({ [CAUSAL_DISPOSITION_KEY]: 'maybe' })] })],
  ['a malformed subject hash', completed({ [SUBJECT_HASH_KEY]: 'sha256:xyz' })],
  ['an unknown lens echo', completed({ lens: 'banana' })],
];

describe('the reviewer result schema', () => {
  it('declares the rdd.local identifier of the reviewer contract', () => {
    expect(schema.$id).toBe('https://rdd.local/schema/review/reviewer/v1.json');
  });

  it.each(VALID)('accepts %s', (_name, value) => {
    expect(validate(value), JSON.stringify(validate.errors)).toBe(true);
  });

  it.each(INVALID)('rejects %s', (_name, value) => {
    expect(validate(value)).toBe(false);
  });

  it('accepts every example the schema publishes', () => {
    for (const example of schema.examples) {
      expect(validate(example), JSON.stringify(validate.errors)).toBe(true);
    }
  });

  it('agrees with the parser on every completed fixture the parser can judge on shape alone', () => {
    const agreeing = [...VALID, ...INVALID].filter(([name]) => !/incomplete|typed status|duplicate|legacy/.test(name));

    for (const [name, value] of agreeing) {
      const parsed = parseLensResult(value, 'reliability');

      expect(parsed.kind === 'parsed', name).toBe(validate(value));
    }
  });
});
