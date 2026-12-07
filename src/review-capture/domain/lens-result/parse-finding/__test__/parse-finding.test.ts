import {
  CAUSAL_DISPOSITION_KEY,
  EVIDENCE_CLASS_KEY,
  PROOF_REFS_KEY,
} from '#review-capture/domain/lens-result/lens-result.constants.ts';
import type { LocationOutcome } from '#review-capture/domain/lens-result/lens-result.model.ts';
import { parseFinding } from '#review-capture/domain/lens-result/parse-finding/parse-finding.ts';
import { parseFindingLocation } from '#review-capture/domain/lens-result/parse-finding-location/parse-finding-location.ts';

vi.mock('#review-capture/domain/lens-result/parse-finding-location/parse-finding-location.ts');

const span = { path: 'internal/a.go', startLine: 7, endLine: 9 };
const wire = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'R3-001',
  location: 'internal/a.go:7-9',
  severity: 'WARNING',
  claim: 'the candidate loses the retry error',
  [PROOF_REFS_KEY]: ['diff: internal/a.go:7'],
  ...overrides,
});
const severe = (overrides: Record<string, unknown> = {}) =>
  wire({
    severity: 'BLOCKER',
    [EVIDENCE_CLASS_KEY]: 'deterministic',
    [CAUSAL_DISPOSITION_KEY]: 'introduced',
    ...overrides,
  });

describe('parseFinding', () => {
  beforeEach(() => {
    vi.mocked(parseFindingLocation).mockReturnValue({ kind: 'parsed', span });
  });

  it('parses a non severe finding with the parsed location span and trimmed text', () => {
    const outcome = parseFinding(
      wire({ claim: '  loses the error  ', [PROOF_REFS_KEY]: ['  diff: a.go:1  '] }),
      0,
      'reliability',
    );

    expect(outcome).toEqual({
      kind: 'parsed',
      value: {
        id: 'R3-001',
        severity: 'WARNING',
        location: span,
        claim: 'loses the error',
        proofRefs: ['diff: a.go:1'],
      },
    });
    expect(parseFindingLocation).toHaveBeenCalledWith('internal/a.go:7-9');
  });

  it('keeps the optional classification of a non severe finding', () => {
    const outcome = parseFinding(
      wire({ [EVIDENCE_CLASS_KEY]: 'inferential', [CAUSAL_DISPOSITION_KEY]: 'pre-existing' }),
      0,
      'reliability',
    );

    expect(outcome).toMatchObject({
      kind: 'parsed',
      value: { evidenceClass: 'inferential', causalDisposition: 'pre-existing' },
    });
  });

  it('parses a severe finding with its evidence class and causal disposition', () => {
    expect(parseFinding(severe(), 0, 'reliability')).toMatchObject({
      kind: 'parsed',
      value: { severity: 'BLOCKER', evidenceClass: 'deterministic', causalDisposition: 'introduced' },
    });
  });
});

describe('parseFinding rejections', () => {
  beforeEach(() => {
    vi.mocked(parseFindingLocation).mockReturnValue({ kind: 'parsed', span });
  });

  it.each([
    ['risk', 'R1-'],
    ['readability', 'R2-'],
    ['reliability', 'R3-'],
    ['resilience', 'R4-'],
  ] as const)('assigns the %s prefix and the position to a finding without an id', (lens, prefix) => {
    const { id: _id, ...withoutId } = wire();

    expect(parseFinding(withoutId, 11, lens)).toMatchObject({ kind: 'parsed', value: { id: `${prefix}012` } });
  });

  it.each([
    ['a non object', 'x', 'malformed', 'findings[0] must be an object'],
    ['an unknown key', wire({ lens: 'reliability' }), 'unknown_field', 'findings[0].lens'],
    [
      'an unsupported severity',
      wire({ severity: 'blocker' }),
      'malformed',
      'findings[0].severity is not a supported severity',
    ],
    ['a blank claim', wire({ claim: '  ' }), 'malformed', 'findings[0].claim must be a non empty string'],
    ['a non string claim', wire({ claim: 5 }), 'malformed', 'findings[0].claim must be a non empty string'],
    [
      'a non string proof ref',
      wire({ [PROOF_REFS_KEY]: [7] }),
      'malformed',
      'findings[0].proof_refs must hold concrete strings',
    ],
    ['a non string location', wire({ location: 7 }), 'malformed', 'findings[0].location must be a string'],
    ['no proof refs', wire({ [PROOF_REFS_KEY]: [] }), 'malformed', 'findings[0].proof_refs must hold concrete strings'],
    [
      'a placeholder proof ref',
      wire({ [PROOF_REFS_KEY]: ['N/A'] }),
      'malformed',
      'findings[0].proof_refs must hold concrete strings',
    ],
    [
      'a non array proof refs',
      wire({ [PROOF_REFS_KEY]: 'diff' }),
      'malformed',
      'findings[0].proof_refs must hold concrete strings',
    ],
    [
      'an unsupported evidence class',
      wire({ [EVIDENCE_CLASS_KEY]: 'maybe' }),
      'malformed',
      'findings[0].evidence_class is not supported',
    ],
    [
      'an unsupported causal disposition',
      wire({ [CAUSAL_DISPOSITION_KEY]: 'maybe' }),
      'malformed',
      'findings[0].causal_disposition is not supported',
    ],
    ['a non string id', wire({ id: 3 }), 'binding_mismatch', 'findings[0].id does not match the finding id schema'],
    ['a non ascii id', wire({ id: 'R3-é' }), 'binding_mismatch', 'findings[0].id does not match the finding id schema'],
    [
      'an id with another lens prefix',
      wire({ id: 'R1-001' }),
      'binding_mismatch',
      'findings[0].id is not bound to the lens: expected_prefix=R3- received_id=R1-001',
    ],
  ])('rejects %s', (_name, value, reason, detail) => {
    expect(parseFinding(value, 0, 'reliability')).toEqual({ kind: 'rejected', reason, detail });
  });
});

describe('parseFinding severe findings', () => {
  beforeEach(() => {
    vi.mocked(parseFindingLocation).mockReturnValue({ kind: 'parsed', span });
  });

  it.each([
    ['both missing', severe({ [EVIDENCE_CLASS_KEY]: undefined, [CAUSAL_DISPOSITION_KEY]: undefined })],
    ['no evidence class', severe({ [EVIDENCE_CLASS_KEY]: undefined })],
    ['no causal disposition', severe({ [CAUSAL_DISPOSITION_KEY]: undefined })],
  ])('rejects a severe finding with %s as incomplete', (_name, value) => {
    expect(parseFinding({ ...value }, 0, 'reliability')).toEqual({
      kind: 'rejected',
      reason: 'incomplete',
      detail: 'findings[0] is severe and requires evidence_class and causal_disposition',
    });
  });

  it('rejects a CRITICAL finding without classification as well', () => {
    expect(parseFinding(wire({ severity: 'CRITICAL' }), 3, 'reliability')).toMatchObject({
      kind: 'rejected',
      reason: 'incomplete',
      detail: 'findings[3] is severe and requires evidence_class and causal_disposition',
    });
  });

  it('rejects a location the grammar refuses as out of scope with the typed reason', () => {
    const invalid: LocationOutcome = { kind: 'invalid', reason: 'line_not_integer' };
    vi.mocked(parseFindingLocation).mockReturnValue(invalid);

    expect(parseFinding(wire({ location: 'a.go:x' }), 2, 'reliability')).toEqual({
      kind: 'rejected',
      reason: 'out_of_scope',
      detail: 'invalid_finding_location: findings[2] line_not_integer',
    });
  });
});
