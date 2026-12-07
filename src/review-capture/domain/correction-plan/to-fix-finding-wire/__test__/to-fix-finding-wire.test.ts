import { createFixFinding } from '#review-capture/domain/correction-plan/__test__/correction-plan.fixture.ts';
import {
  CAUSAL_DISPOSITION_KEY,
  EVIDENCE_CLASS_KEY,
  PROOF_REFS_KEY,
} from '#review-capture/domain/correction-plan/correction-plan.constants.ts';
import { toFixFindingWire } from '#review-capture/domain/correction-plan/to-fix-finding-wire/to-fix-finding-wire.ts';

describe('toFixFindingWire', () => {
  it('renders a finding with snake case keys and its location as path:line', () => {
    expect(toFixFindingWire(createFixFinding())).toEqual({
      id: 'R3-001',
      lens: 'reliability',
      location: 'src/a.ts:12',
      severity: 'critical',
      claim: 'the value is stale',
      [PROOF_REFS_KEY]: ['src/a.ts:12 reads the stale value'],
      evidence: 'src/a.ts:12 reproduces the failure',
      [EVIDENCE_CLASS_KEY]: 'deterministic',
      [CAUSAL_DISPOSITION_KEY]: 'introduced',
    });
  });

  it('renders a finding located by path alone as the bare path', () => {
    expect(toFixFindingWire(createFixFinding({ location: { path: 'src/b.ts' } }))).toMatchObject({
      location: 'src/b.ts',
    });
  });
});
