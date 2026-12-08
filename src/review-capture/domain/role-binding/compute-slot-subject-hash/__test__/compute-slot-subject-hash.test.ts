import { computeSlotSubjectHash } from '#review-capture/domain/role-binding/compute-slot-subject-hash/compute-slot-subject-hash.ts';
import {
  LENS_KEY,
  LINEAGE_KEY,
  ORDER_KEY,
  PHASE_REVISION_KEY,
  TARGET_IDENTITY_KEY,
} from '#review-capture/domain/role-binding/role-binding.constants.ts';
import { hashRoleRequest } from '#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts';

vi.mock('#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts');

const slot = {
  lineage: 'review-0123456789abcdef',
  phaseRevision: 'sha256:phase',
  targetIdentity: 'sha256:target',
  lens: 'risk' as const,
  order: 1,
};

describe('computeSlotSubjectHash', () => {
  it('hashes the lineage, phase revision, target, lens and order under its own domain', () => {
    vi.mocked(hashRoleRequest).mockReturnValue('sha256:slot');

    expect(computeSlotSubjectHash(slot)).toBe('sha256:slot');
    expect(hashRoleRequest).toHaveBeenCalledWith('rdd.review-slot-subject/v1', {
      [LINEAGE_KEY]: slot.lineage,
      [PHASE_REVISION_KEY]: slot.phaseRevision,
      [TARGET_IDENTITY_KEY]: slot.targetIdentity,
      [LENS_KEY]: 'risk',
      [ORDER_KEY]: 1,
    });
  });
});
