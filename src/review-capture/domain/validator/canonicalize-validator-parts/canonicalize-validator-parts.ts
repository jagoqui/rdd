import type { FixFinding } from '#review-capture/domain/correction-plan/correction-plan.model.ts';
import type {
  CanonicalValidatorParts,
  ValidatorRequestParts,
} from '#review-capture/domain/validator/validator.model.ts';

const byId = (left: FixFinding, right: FixFinding): number => (left.id < right.id ? -1 : 1);

export const canonicalizeValidatorParts = ({
  fixFindings,
  correctionPaths,
}: Pick<ValidatorRequestParts, 'fixFindings' | 'correctionPaths'>): CanonicalValidatorParts => {
  const sorted = [...fixFindings].sort(byId);
  return {
    fixFindingIds: sorted.map(({ id }) => id),
    fixFindings: sorted,
    correctionPaths: [...new Set(correctionPaths)].sort(),
  };
};
