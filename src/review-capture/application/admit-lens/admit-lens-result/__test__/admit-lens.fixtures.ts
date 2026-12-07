import type { AdmitLensInput } from '#review-capture/application/admit-lens/admit-lens.model.ts';
import { admitLensResult } from '#review-capture/application/admit-lens/admit-lens-result/admit-lens-result.ts';
import type { ChangedLineIndex } from '#review-capture/domain/changed-line/changed-line.model.ts';
import {
  CAUSAL_DISPOSITION_KEY,
  EVIDENCE_CLASS_KEY,
  FINDINGS_KEY,
  PROOF_REFS_KEY,
} from '#review-capture/domain/lens-result/lens-result.constants.ts';

export const SUBJECT = `sha256:${'2'.repeat(64)}`;
export const MANIFEST = ['internal/a.go', 'internal/b.go', 'cmd/main.go'];

const LINE_COUNTS: Record<string, number> = { 'internal/a.go': 30, 'internal/b.go': 5 };
export const lineIndex = (degraded: ReadonlyArray<string> = []): ChangedLineIndex => ({
  addedLines: (path) =>
    path === 'internal/a.go'
      ? [
          { start: 7, end: 9 },
          { start: 20, end: 20 },
        ]
      : undefined,
  lineCount: (path) => LINE_COUNTS[path],
  isDegraded: (path) => degraded.includes(path),
});
export const finding = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  id: 'R3-001',
  location: 'internal/a.go:7',
  severity: 'WARNING',
  claim: 'the candidate loses the retry error',
  [PROOF_REFS_KEY]: ['diff: internal/a.go:7'],
  ...overrides,
});
export const blocker = (overrides: Record<string, unknown> = {}) =>
  finding({
    severity: 'BLOCKER',
    [EVIDENCE_CLASS_KEY]: 'deterministic',
    [CAUSAL_DISPOSITION_KEY]: 'introduced',
    ...overrides,
  });
export const output = (overrides: Record<string, unknown> = {}): Record<string, unknown> => ({
  inspection: { status: 'completed', paths: ['internal/b.go', 'internal/a.go', 'cmd/main.go'] },
  findings: [finding()],
  evidence: ['inspection: internal/a.go:7 and internal/b.go:1', 'test: go test ./internal/reviewtransaction'],
  ...overrides,
});
export const admit = (raw: string | Record<string, unknown>, overrides: Partial<AdmitLensInput> = {}) =>
  admitLensResult({
    raw: typeof raw === 'string' ? raw : JSON.stringify(raw),
    binding: {
      lineage: 'review-0123456789abcdef',
      revision: `sha256:${'1'.repeat(64)}`,
      subjectHash: SUBJECT,
      role: 'lens',
      lens: 'reliability',
      order: 0,
    },
    manifestPaths: MANIFEST,
    changedLines: lineIndex(),
    ...overrides,
  });
export const rejection = (decision: ReturnType<typeof admit>) =>
  decision.kind === 'rejected' ? { reason: decision.reason, detail: decision.detail } : decision;
export const dispositionsOf = (decision: ReturnType<typeof admit>) =>
  decision.kind === 'admitted'
    ? Object.fromEntries(
        (Array.isArray(decision.role.value[FINDINGS_KEY]) ? decision.role.value[FINDINGS_KEY] : []).map((item) => [
          item.id,
          item.causal_disposition,
        ]),
      )
    : decision;
