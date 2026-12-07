import { createFixFinding } from '#review-capture/domain/correction-plan/__test__/correction-plan.fixture.ts';
import { canonicalizeValidatorParts } from '#review-capture/domain/validator/canonicalize-validator-parts/canonicalize-validator-parts.ts';

describe('canonicalizeValidatorParts', () => {
  it('sorts the findings by id, lists their ids and sorts and dedupes the correction paths', () => {
    const second = createFixFinding({ id: 'R3-002' });
    const first = createFixFinding({ id: 'R1-001' });
    const third = createFixFinding({ id: 'R4-003' });

    expect(
      canonicalizeValidatorParts({ fixFindings: [second, third, first], correctionPaths: ['b.ts', 'a.ts', 'b.ts'] }),
    ).toEqual({
      fixFindingIds: ['R1-001', 'R3-002', 'R4-003'],
      fixFindings: [first, second, third],
      correctionPaths: ['a.ts', 'b.ts'],
    });
  });

  it('keeps the inputs untouched', () => {
    const findings = [createFixFinding({ id: 'R2' }), createFixFinding({ id: 'R1' })];
    const paths = ['b', 'a'];

    canonicalizeValidatorParts({ fixFindings: findings, correctionPaths: paths });

    expect(findings.map(({ id }) => id)).toEqual(['R2', 'R1']);
    expect(paths).toEqual(['b', 'a']);
  });
});
