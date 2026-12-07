import { reject } from '#review-capture/domain/admission/reject/reject.ts';
import { REVIEW_LENSES } from '#review-capture/domain/review-lens/review-lens.constants.ts';
import type { LensBindingOutcome, RoleBinding } from '#review-capture/domain/role-binding/role-binding.model.ts';

export const resolveLensBinding = ({ role, lens, order }: RoleBinding): LensBindingOutcome => {
  const bound = REVIEW_LENSES.find((candidate) => candidate === lens);
  if (role !== 'lens' || bound === undefined || order === undefined || !Number.isInteger(order) || order < 0) {
    return reject('binding_mismatch', 'the binding does not name one lens slot');
  }
  return { kind: 'bound', lens: bound, order };
};
