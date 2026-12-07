import { createFixFinding } from '#review-capture/domain/correction-plan/__test__/correction-plan.fixture.ts';
import {
  CORRECTION_BUDGET_KEY,
  EXPECTED_REVISION_KEY,
  FIX_FINDING_IDS_KEY,
  REQUEST_HASH_KEY,
} from '#review-capture/domain/correction-plan/correction-plan.constants.ts';
import { toCorrectionPlanWire } from '#review-capture/domain/correction-plan/to-correction-plan-wire/to-correction-plan-wire.ts';
import { toFixFindingWire } from '#review-capture/domain/correction-plan/to-fix-finding-wire/to-fix-finding-wire.ts';
import { LINEAGE_ID_KEY, TARGET_IDENTITY_KEY } from '#review-capture/domain/role-prompt/role-prompt.constants.ts';

vi.mock('#review-capture/domain/correction-plan/to-fix-finding-wire/to-fix-finding-wire.ts');

describe('toCorrectionPlanWire', () => {
  it('renders the request with snake case keys and every finding through its own wire', () => {
    vi.mocked(toFixFindingWire).mockImplementation(({ id }) => ({ wired: id }));
    const findings = [createFixFinding(), createFixFinding({ id: 'R3-002' })];

    const wire = toCorrectionPlanWire({
      schema: 'rdd.review-correction-plan-request/v1',
      requestHash: 'sha256:plan',
      lineage: 'review-0123456789abcdef',
      revision: 'sha256:rev',
      targetIdentity: 'sha256:target',
      budget: 12,
      fixFindingIds: ['R3-001', 'R3-002'],
      findings,
    });

    expect(wire).toEqual({
      schema: 'rdd.review-correction-plan-request/v1',
      [REQUEST_HASH_KEY]: 'sha256:plan',
      [LINEAGE_ID_KEY]: 'review-0123456789abcdef',
      [EXPECTED_REVISION_KEY]: 'sha256:rev',
      [TARGET_IDENTITY_KEY]: 'sha256:target',
      [CORRECTION_BUDGET_KEY]: 12,
      [FIX_FINDING_IDS_KEY]: ['R3-001', 'R3-002'],
      findings: [{ wired: 'R3-001' }, { wired: 'R3-002' }],
    });
  });
});
