import type {
  CandidateContext,
  ManifestEntry,
  TreeEntry,
} from '#review-capture/domain/candidate-context/candidate-context.model.ts';
import type { CandidateTarget } from '#review-capture/domain/candidate-target/candidate-target.model.ts';

export const createTreeEntry = (overrides: Partial<TreeEntry> = {}): TreeEntry => ({
  path: 'src/a.ts',
  mode: '100644',
  kind: 'blob',
  id: 'a'.repeat(40),
  ...overrides,
});

export const createManifestEntry = (overrides: Partial<ManifestEntry> = {}): ManifestEntry => ({
  path: 'src/a.ts',
  status: 'modified',
  binary: false,
  generated: false,
  additions: 1,
  deletions: 1,
  ...overrides,
});

export const createTarget = (overrides: Partial<CandidateTarget> = {}): CandidateTarget => ({
  kind: 'current-changes',
  baseTree: 'b'.repeat(40),
  candidateTree: 'c'.repeat(40),
  identity: `sha256:${'d'.repeat(64)}`,
  pathsDigest: `sha256:${'e'.repeat(64)}`,
  ...overrides,
});

export const bytesOf = (text: string): Uint8Array => new TextEncoder().encode(text);

export const createCandidateContext = (overrides: Partial<CandidateContext> = {}): CandidateContext => ({
  subjectHash: `sha256:${'f'.repeat(64)}`,
  manifest: [createManifestEntry()],
  nameStatus: 'M\tsrc/a.ts\n',
  numstat: '1\t1\tsrc/a.ts\n',
  patch: '',
  omittedPaths: [],
  promptBytes: 10,
  ...overrides,
});
