import { findingSupportsCausality } from '#review-capture/domain/causality/finding-supports-causality/finding-supports-causality.ts';
import type { ChangedLineIndex, LineRange } from '#review-capture/domain/changed-line/changed-line.model.ts';
import type { LensFinding } from '#review-capture/domain/lens-result/lens-result.model.ts';
import type { CausalDisposition } from '#review-capture/domain/review-finding/review-finding.model.ts';

const index = (
  parts: {
    added?: Record<string, ReadonlyArray<LineRange>>;
    lines?: Record<string, number>;
    degraded?: Array<string>;
  } = {},
): ChangedLineIndex => ({
  addedLines: (path) => parts.added?.[path],
  lineCount: (path) => parts.lines?.[path],
  isDegraded: (path) => parts.degraded?.includes(path) ?? false,
});
const finding = (causalDisposition: CausalDisposition, startLine = 7, endLine = 7): LensFinding => ({
  id: 'R3-001',
  severity: 'BLOCKER',
  location: { path: 'internal/a.go', startLine, endLine },
  claim: 'c',
  proofRefs: ['p'],
  evidenceClass: 'deterministic',
  causalDisposition,
});

describe('findingSupportsCausality', () => {
  describe.each(['introduced', 'worsened'] as const)('%s', (disposition) => {
    const added = {
      'internal/a.go': [
        { start: 3, end: 4 },
        { start: 7, end: 9 },
      ],
    };

    it.each([
      ['inside one added range', 7, 7],
      ['at the start of a range', 7, 8],
      ['at the end of a range', 9, 9],
      ['the whole range', 7, 9],
      ['a one line range', 3, 3],
    ])('supports a finding %s', (_name, start, end) => {
      expect(findingSupportsCausality(finding(disposition, start, end), index({ added }))).toBe('supported');
    });

    it.each([
      ['on an unchanged line', 5, 5],
      ['straddling the end of a range', 9, 10],
      ['straddling two ranges', 4, 7],
      ['before every range', 1, 1],
    ])('does not support a finding %s', (_name, start, end) => {
      expect(findingSupportsCausality(finding(disposition, start, end), index({ added }))).toBe('unsupported');
    });

    it('does not support a path without added lines', () => {
      expect(findingSupportsCausality(finding(disposition), index())).toBe('unsupported');
    });

    it('marks an unsupported finding on a degraded path as degraded', () => {
      expect(findingSupportsCausality(finding(disposition), index({ degraded: ['internal/a.go'] }))).toBe('degraded');
    });

    it('keeps a supported finding on a degraded path supported', () => {
      expect(findingSupportsCausality(finding(disposition), index({ added, degraded: ['internal/a.go'] }))).toBe(
        'supported',
      );
    });
  });

  describe('behavior-activated', () => {
    const lines = { 'internal/a.go': 10 };

    it.each([
      ['inside the file', 7, 7],
      ['ending on the last line', 9, 10],
    ])('supports a finding %s', (_name, start, end) => {
      expect(findingSupportsCausality(finding('behavior-activated', start, end), index({ lines }))).toBe('supported');
    });

    it('does not need the line to be added', () => {
      expect(findingSupportsCausality(finding('behavior-activated'), index({ lines, added: {} }))).toBe('supported');
    });

    it('does not support a finding that ends past the last line', () => {
      expect(findingSupportsCausality(finding('behavior-activated', 9, 11), index({ lines }))).toBe('unsupported');
    });

    it('does not support a path without a line count', () => {
      expect(findingSupportsCausality(finding('behavior-activated'), index())).toBe('unsupported');
    });

    it('marks an unsupported finding on a degraded path as degraded', () => {
      expect(findingSupportsCausality(finding('behavior-activated'), index({ degraded: ['internal/a.go'] }))).toBe(
        'degraded',
      );
    });
  });

  it.each(['pre-existing', 'base-only', 'unknown'] as const)('does not support a %s claim', (disposition) => {
    expect(
      findingSupportsCausality(finding(disposition), index({ added: { 'internal/a.go': [{ start: 1, end: 99 }] } })),
    ).toBe('unsupported');
  });
});
