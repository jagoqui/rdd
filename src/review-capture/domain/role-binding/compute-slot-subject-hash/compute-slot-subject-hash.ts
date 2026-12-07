import {
  LENS_KEY,
  LINEAGE_KEY,
  ORDER_KEY,
  PHASE_REVISION_KEY,
  SLOT_SUBJECT_HASH_DOMAIN,
  TARGET_IDENTITY_KEY,
} from '#review-capture/domain/role-binding/role-binding.constants.ts';
import type { SlotSubject } from '#review-capture/domain/role-binding/role-binding.model.ts';
import { hashRoleRequest } from '#review-capture/domain/role-prompt/hash-role-request/hash-role-request.ts';

export const computeSlotSubjectHash = ({ lineage, phaseRevision, targetIdentity, lens, order }: SlotSubject): string =>
  hashRoleRequest(SLOT_SUBJECT_HASH_DOMAIN, {
    [LINEAGE_KEY]: lineage,
    [PHASE_REVISION_KEY]: phaseRevision,
    [TARGET_IDENTITY_KEY]: targetIdentity,
    [LENS_KEY]: lens,
    [ORDER_KEY]: order,
  });
