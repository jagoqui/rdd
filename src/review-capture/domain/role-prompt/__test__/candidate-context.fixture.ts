import type { CandidateContext } from '#review-capture/domain/candidate-context/candidate-context.model.ts';

export const SUBJECT_HASH = `sha256:${'a'.repeat(64)}`;
export const REVISION = `sha256:${'b'.repeat(64)}`;
export const TARGET_IDENTITY = `sha256:${'c'.repeat(64)}`;
export const LINEAGE = 'review-0123456789abcdef';

export const createCandidateContext = (overrides: Partial<CandidateContext> = {}): CandidateContext => ({
  subjectHash: SUBJECT_HASH,
  manifest: [
    { path: 'src/a.ts', status: 'modified', binary: false, generated: false, additions: 3, deletions: 1 },
    {
      path: 'src/b.ts',
      oldPath: 'src/old-b.ts',
      status: 'renamed',
      binary: false,
      generated: false,
      additions: 0,
      deletions: 0,
    },
    { path: 'dist/gen.js', status: 'added', binary: false, generated: true, additions: 40, deletions: 0 },
  ],
  nameStatus: 'M\tsrc/a.ts\nR100\tsrc/old-b.ts\tsrc/b.ts\nA\tdist/gen.js\n',
  numstat: '3\t1\tsrc/a.ts\n0\t0\tsrc/b.ts\n40\t0\tdist/gen.js\n',
  patch: 'diff --git a/src/a.ts b/src/a.ts\n--- a/src/a.ts\n+++ b/src/a.ts\n@@ -1 +1,3 @@\n+const x = 1;\n',
  omittedPaths: ['dist/gen.js'],
  promptBytes: 1000,
  ...overrides,
});
