import { PROCESS_SPAWN_LINE } from '#assessment/domain/risk-evidence/detect-process-boundary/detect-process-boundary.constants.ts';
import { isCommentOnlySourceLine } from '#assessment/domain/risk-evidence/is-comment-only-source-line/is-comment-only-source-line.ts';
import { isContentScanEligiblePath } from '#assessment/domain/risk-evidence/is-content-scan-eligible-path/is-content-scan-eligible-path.ts';
import { isTestRiskPath } from '#assessment/domain/risk-evidence/is-test-risk-path/is-test-risk-path.ts';
import { pathExtension } from '#assessment/domain/risk-evidence/path-extension/path-extension.ts';
import type { RiskReason } from '#assessment/domain/risk-reason/risk-reason.model.ts';

const isExtensionless = (path: string): boolean => pathExtension(path) === '';

const hasSpawnLine = (path: string, lines: ReadonlyArray<string>): boolean =>
  lines.some((line) => !isCommentOnlySourceLine(path, line) && PROCESS_SPAWN_LINE.test(line));

export const detectProcessBoundary = (input: {
  readonly path: string;
  readonly addedLines: ReadonlyArray<string>;
  readonly hasInterpreterDirective: boolean;
}): RiskReason | undefined => {
  const { path, addedLines, hasInterpreterDirective } = input;
  const scanned = isContentScanEligiblePath(path) && !isTestRiskPath(path);
  const directive = hasInterpreterDirective && (scanned || isExtensionless(path));
  return directive || (scanned && hasSpawnLine(path, addedLines))
    ? { code: 'process_boundary', signal: 'shell_process', path }
    : undefined;
};
