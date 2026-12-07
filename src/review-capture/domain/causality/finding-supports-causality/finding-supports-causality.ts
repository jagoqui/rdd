import type { CausalSupport } from '#review-capture/domain/causality/causality.model.ts';
import type { ChangedLineIndex } from '#review-capture/domain/changed-line/changed-line.model.ts';
import type { LensFinding } from '#review-capture/domain/lens-result/lens-result.model.ts';

const isSupported = ({ location, causalDisposition }: LensFinding, index: ChangedLineIndex): boolean => {
  const { path, startLine, endLine } = location;
  if (causalDisposition === 'behavior-activated') {
    const lineCount = index.lineCount(path);
    return lineCount !== undefined && endLine <= lineCount;
  }
  if (causalDisposition === 'introduced' || causalDisposition === 'worsened') {
    return (index.addedLines(path) ?? []).some((range) => range.start <= startLine && endLine <= range.end);
  }
  return false;
};

export const findingSupportsCausality = (finding: LensFinding, index: ChangedLineIndex): CausalSupport => {
  if (isSupported(finding, index)) {
    return 'supported';
  }
  return index.isDegraded(finding.location.path) ? 'degraded' : 'unsupported';
};
