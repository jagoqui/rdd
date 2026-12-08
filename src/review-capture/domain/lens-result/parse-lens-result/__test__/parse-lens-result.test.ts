import { SUBJECT_HASH_KEY } from '#review-capture/domain/lens-result/lens-result.constants.ts';
import type { LensFinding } from '#review-capture/domain/lens-result/lens-result.model.ts';
import { parseFinding } from '#review-capture/domain/lens-result/parse-finding/parse-finding.ts';
import { parseInspection } from '#review-capture/domain/lens-result/parse-inspection/parse-inspection.ts';
import { parseLensResult } from '#review-capture/domain/lens-result/parse-lens-result/parse-lens-result.ts';

vi.mock('#review-capture/domain/lens-result/parse-inspection/parse-inspection.ts');
vi.mock('#review-capture/domain/lens-result/parse-finding/parse-finding.ts');

const HASH = `sha256:${'a'.repeat(64)}`;
const finding: LensFinding = {
  id: 'R3-001',
  severity: 'WARNING',
  location: { path: 'a.go', startLine: 1, endLine: 1 },
  claim: 'c',
  proofRefs: ['p'],
};
const wire = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  inspection: { status: 'completed', paths: ['a.go'] },
  findings: [{ any: 'thing' }],
  evidence: ['inspected the frozen candidate'],
  ...overrides,
});

describe('parseLensResult', () => {
  beforeEach(() => {
    vi.mocked(parseInspection).mockReturnValue({ kind: 'parsed', value: { status: 'completed', paths: ['a.go'] } });
    vi.mocked(parseFinding).mockReturnValue({ kind: 'parsed', value: finding });
  });

  it('assembles the parsed inspection, findings and trimmed evidence', () => {
    const outcome = parseLensResult(wire({ evidence: ['  inspected a.go  ', 'ran the tests'] }), 'reliability');

    expect(outcome).toEqual({
      kind: 'parsed',
      value: {
        inspection: { status: 'completed', paths: ['a.go'] },
        findings: [finding],
        evidence: ['inspected a.go', 'ran the tests'],
      },
    });
    expect(parseInspection).toHaveBeenCalledWith({ status: 'completed', paths: ['a.go'] });
    expect(parseFinding).toHaveBeenCalledWith({ any: 'thing' }, 0, 'reliability');
  });

  it('keeps the optional lens and subject hash echoes, accepting the review- lens form', () => {
    expect(
      parseLensResult(wire({ lens: 'review-reliability', [SUBJECT_HASH_KEY]: HASH }), 'reliability'),
    ).toMatchObject({
      kind: 'parsed',
      value: { lens: 'reliability', subjectHash: HASH },
    });
    expect(parseLensResult(wire({ lens: 'risk' }), 'reliability')).toMatchObject({
      kind: 'parsed',
      value: { lens: 'risk' },
    });
  });

  it('does not read findings or evidence of an inspection that is not completed', () => {
    vi.mocked(parseInspection).mockReturnValue({
      kind: 'parsed',
      value: { status: 'incomplete', paths: [], reason: 'denied' },
    });

    expect(parseLensResult({ inspection: { status: 'incomplete' }, findings: 'garbage', evidence: 7 }, 'risk')).toEqual(
      {
        kind: 'parsed',
        value: { inspection: { status: 'incomplete', paths: [], reason: 'denied' }, findings: [], evidence: [] },
      },
    );
    expect(parseFinding).not.toHaveBeenCalled();
  });
});

describe('parseLensResult rejections', () => {
  beforeEach(() => {
    vi.mocked(parseInspection).mockReturnValue({ kind: 'parsed', value: { status: 'completed', paths: ['a.go'] } });
    vi.mocked(parseFinding).mockReturnValue({ kind: 'parsed', value: finding });
  });

  it('passes the inspection rejection through', () => {
    vi.mocked(parseInspection).mockReturnValue({ kind: 'rejected', reason: 'malformed', detail: 'inspection x' });

    expect(parseLensResult(wire(), 'risk')).toEqual({ kind: 'rejected', reason: 'malformed', detail: 'inspection x' });
  });

  it('passes the first finding rejection through and stops', () => {
    vi.mocked(parseFinding)
      .mockReturnValueOnce({ kind: 'parsed', value: finding })
      .mockReturnValueOnce({ kind: 'rejected', reason: 'unknown_field', detail: 'findings[1].x' })
      .mockReturnValue({ kind: 'parsed', value: finding });

    expect(parseLensResult(wire({ findings: [{}, {}, {}] }), 'risk')).toEqual({
      kind: 'rejected',
      reason: 'unknown_field',
      detail: 'findings[1].x',
    });
    expect(parseFinding).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['an unknown top level key', wire({ extra: 1 }), 'unknown_field', 'extra'],
    ['a missing inspection', { findings: [], evidence: ['x'] }, 'malformed', 'inspection is required'],
    ['a missing findings array', { inspection: {}, evidence: ['x'] }, 'malformed', 'findings must be an array'],
    ['a non array findings', wire({ findings: {} }), 'malformed', 'findings must be an array'],
    [
      'a missing evidence',
      { inspection: {}, findings: [] },
      'malformed',
      'evidence must be a non empty array of concrete strings',
    ],
    [
      'an empty evidence',
      wire({ evidence: [] }),
      'malformed',
      'evidence must be a non empty array of concrete strings',
    ],
    [
      'a placeholder evidence',
      wire({ evidence: ['TODO'] }),
      'malformed',
      'evidence must be a non empty array of concrete strings',
    ],
    [
      'a non string evidence',
      wire({ evidence: [4] }),
      'malformed',
      'evidence must be a non empty array of concrete strings',
    ],
    ['an unsupported lens echo', wire({ lens: 'banana' }), 'malformed', 'lens is not a supported lens'],
    ['a non string lens echo', wire({ lens: 4 }), 'malformed', 'lens is not a supported lens'],
    [
      'a malformed subject hash',
      wire({ [SUBJECT_HASH_KEY]: 'sha256:xyz' }),
      'malformed',
      'subject_hash is not a sha256 digest',
    ],
  ])('rejects %s', (_name, value, reason, detail) => {
    expect(parseLensResult(value, 'risk')).toEqual({ kind: 'rejected', reason, detail });
  });
});
