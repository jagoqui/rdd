import { classifyFinding } from '#review-capture/domain/finding-outcome/classify-finding/classify-finding.ts';
import type { RefuterOutcome } from '#review-capture/domain/finding-outcome/finding-outcome.model.ts';
import type { ReviewFinding } from '#review-capture/domain/review-finding/review-finding.model.ts';

const finding = (overrides: Partial<ReviewFinding> = {}): ReviewFinding => ({
  id: 'R3-001',
  severity: 'blocker',
  location: { path: 'tracked.txt', line: 1 },
  claim: 'observable failure',
  evidenceClass: 'deterministic',
  causalDisposition: 'introduced',
  ...overrides,
});

describe('classifyFinding', () => {
  it.each(['major', 'minor', 'info'] as const)('classifies a non severe %s finding as info', (severity) => {
    expect(classifyFinding(finding({ severity }))).toBe('info');
  });

  it.each(['corroborated', 'refuted', 'inconclusive'] as const)(
    'keeps a non severe finding info whatever the refuter says (%s)',
    (outcome) => {
      expect(classifyFinding(finding({ severity: 'major' }), outcome)).toBe('info');
    },
  );

  it.each(['blocker', 'critical'] as const)('treats %s as severe', (severity) => {
    expect(classifyFinding(finding({ severity }))).toBe('corroborated');
  });
});

describe('classifyFinding severe with insufficient evidence or unknown causality', () => {
  it.each([
    ['insufficient evidence', { evidenceClass: 'insufficient' }],
    ['an unknown causality', { causalDisposition: 'unknown' }],
    ['an unsupported evidence class', { evidenceClass: 'bogus' }],
    ['a downgraded candidate claim', { causalDisposition: 'unknown', evidenceClass: 'inferential' }],
  ] as const)('is inconclusive with %s', (_name, overrides) => {
    expect(classifyFinding({ ...finding(), ...overrides })).toBe('inconclusive');
  });

  it('is inconclusive with no evidence class', () => {
    const { evidenceClass: _evidenceClass, ...withoutClass } = finding();

    expect(classifyFinding(withoutClass)).toBe('inconclusive');
  });

  it('is inconclusive with no causal disposition', () => {
    const { causalDisposition: _causalDisposition, ...withoutCausality } = finding();

    expect(classifyFinding(withoutCausality)).toBe('inconclusive');
  });

  it('stays inconclusive even when the refuter corroborates', () => {
    expect(classifyFinding(finding({ causalDisposition: 'unknown' }), 'corroborated')).toBe('inconclusive');
  });
});

describe('classifyFinding severe pre-existing or base-only', () => {
  it.each(['pre-existing', 'base-only'] as const)('is a follow up when %s', (causalDisposition) => {
    expect(classifyFinding(finding({ causalDisposition }))).toBe('follow_up');
    expect(classifyFinding(finding({ causalDisposition, evidenceClass: 'inferential' }), 'refuted')).toBe('follow_up');
  });

  it('is inconclusive rather than a follow up when the evidence is insufficient', () => {
    expect(classifyFinding(finding({ causalDisposition: 'pre-existing', evidenceClass: 'insufficient' }))).toBe(
      'inconclusive',
    );
  });
});

describe('classifyFinding severe and candidate caused', () => {
  it.each(['introduced', 'worsened', 'behavior-activated'] as const)(
    'is corroborated when deterministic with no refuter (%s)',
    (causalDisposition) => {
      expect(classifyFinding(finding({ causalDisposition }))).toBe('corroborated');
    },
  );

  it.each(['introduced', 'worsened', 'behavior-activated'] as const)(
    'needs refutation when inferential with no refuter (%s)',
    (causalDisposition) => {
      expect(classifyFinding(finding({ causalDisposition, evidenceClass: 'inferential' }))).toBe('needs_refutation');
    },
  );

  it.each([
    ['deterministic', 'corroborated', 'corroborated'],
    ['deterministic', 'refuted', 'refuted'],
    ['deterministic', 'inconclusive', 'inconclusive'],
    ['inferential', 'corroborated', 'corroborated'],
    ['inferential', 'refuted', 'refuted'],
    ['inferential', 'inconclusive', 'inconclusive'],
  ] as const)('takes the refuter outcome for a %s finding: %s gives %s', (evidenceClass, refuter, expected) => {
    const outcome: RefuterOutcome = refuter;

    expect(classifyFinding(finding({ evidenceClass }), outcome)).toBe(expected);
  });
});
