import { createHash, timingSafeEqual } from 'node:crypto';

import { RECOVERY_AUTHORIZATION_SCHEMA } from '#review-recover/domain/recovery-binding/render-recovery-binding.constants.ts';
import type {
  RecoveryBindingSubject,
  RecoverySigner,
} from '#review-recover/domain/recovery-binding/render-recovery-binding.model.ts';

// Nine LF-separated lines with no trailing newline: the maintainer signs which authority is recovered into which
// successor, over which target, under which disposition, by whom and why. It is re-derived, never stored.
export const renderRecoveryBinding = (subject: RecoveryBindingSubject, { actor, reason }: RecoverySigner): string =>
  [
    RECOVERY_AUTHORIZATION_SCHEMA,
    `repository=${subject.repository}`,
    `predecessor_lineage=${subject.predecessorLineage}`,
    `predecessor_revision=${subject.predecessorRevision}`,
    `successor_lineage=${subject.successorLineage}`,
    `disposition=${subject.disposition}`,
    `target_identity=${subject.targetIdentity}`,
    `actor=${actor}`,
    `reason=${reason}`,
  ].join('\n');

// The length is public; only the same-length content comparison must not exit early.
export const sameAuthorization = (expected: string, given: string): boolean => {
  const left = Buffer.from(expected);
  const right = Buffer.from(given);
  return left.length === right.length && timingSafeEqual(left, right);
};

export const authorizationSha256 = (authorization: string): string =>
  createHash('sha256').update(authorization).digest('hex');
