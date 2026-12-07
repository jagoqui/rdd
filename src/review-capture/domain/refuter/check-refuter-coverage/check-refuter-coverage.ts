import type { RefuterVerdict } from '#review-capture/domain/refuter/refuter.model.ts';
import { rejectRole } from '#review-capture/domain/role-prompt/reject-role/reject-role.ts';
import type { RoleRejection } from '#review-capture/domain/role-prompt/role-prompt.model.ts';

export const checkRefuterCoverage = (
  verdicts: ReadonlyArray<RefuterVerdict>,
  expectedIds: ReadonlyArray<string>,
): RoleRejection | undefined => {
  const answered = verdicts.map(({ findingId }) => findingId);
  const unexpected = answered.find((id) => !expectedIds.includes(id));
  if (unexpected !== undefined) {
    return rejectRole('out_of_scope', `the refuter answered ${unexpected}, which was not issued`);
  }
  const repeated = answered.find((id, index) => answered.indexOf(id) !== index);
  if (repeated !== undefined) {
    return rejectRole('coverage', `the refuter answered ${repeated} more than once`);
  }
  const missing = expectedIds.find((id) => !answered.includes(id));
  return missing === undefined ? undefined : rejectRole('coverage', `the refuter did not answer ${missing}`);
};
