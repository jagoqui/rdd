import {
  CAUSAL_DISPOSITION_KEY,
  EVIDENCE_CLASS_KEY,
  PROOF_REFS_KEY,
  SUBJECT_HASH_KEY,
} from '#review-capture/domain/lens-result/lens-result.constants.ts';
import type { LensResult } from '#review-capture/domain/lens-result/lens-result.model.ts';
import { toLensResultWire } from '#review-capture/domain/lens-result/to-lens-result-wire/to-lens-result-wire.ts';

const HASH = `sha256:${'2'.repeat(64)}`;
const result: LensResult = {
  inspection: { status: 'completed', paths: ['internal/b.go', 'internal/a.go'], reason: 'ignored' },
  findings: [
    {
      id: 'R3-001',
      severity: 'BLOCKER',
      location: { path: 'internal/a.go', startLine: 7, endLine: 9 },
      claim: 'the retry error is lost',
      proofRefs: ['diff: internal/a.go:7'],
      evidenceClass: 'deterministic',
      causalDisposition: 'unknown',
    },
    {
      id: 'R3-002',
      severity: 'WARNING',
      location: { path: 'internal/b.go', startLine: 4, endLine: 4 },
      claim: 'naming',
      proofRefs: ['diff: internal/b.go:4'],
    },
  ],
  evidence: ['inspected both paths'],
};

describe('toLensResultWire', () => {
  it('builds the canonical wire value with the bound subject and lens and sorted inspection paths', () => {
    expect(toLensResultWire(result, 'reliability', HASH)).toEqual({
      [SUBJECT_HASH_KEY]: HASH,
      lens: 'reliability',
      inspection: { status: 'completed', paths: ['internal/a.go', 'internal/b.go'] },
      findings: [
        {
          id: 'R3-001',
          location: 'internal/a.go:7-9',
          severity: 'BLOCKER',
          claim: 'the retry error is lost',
          [PROOF_REFS_KEY]: ['diff: internal/a.go:7'],
          [EVIDENCE_CLASS_KEY]: 'deterministic',
          [CAUSAL_DISPOSITION_KEY]: 'unknown',
        },
        {
          id: 'R3-002',
          location: 'internal/b.go:4',
          severity: 'WARNING',
          claim: 'naming',
          [PROOF_REFS_KEY]: ['diff: internal/b.go:4'],
        },
      ],
      evidence: ['inspected both paths'],
    });
  });

  it('does not mutate the parsed result', () => {
    toLensResultWire(result, 'reliability', HASH);

    expect(result.inspection.paths).toEqual(['internal/b.go', 'internal/a.go']);
  });
});
