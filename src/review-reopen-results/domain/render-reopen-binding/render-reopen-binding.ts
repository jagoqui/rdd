import { timingSafeEqual } from 'node:crypto';
import { REOPEN_AUTHORIZATION_SCHEMA } from '#review-reopen-results/domain/render-reopen-binding/render-reopen-binding.constants.ts';
import type {
  ReopenableState,
  ReopenedRole,
} from '#review-reopen-results/domain/reopenable-state/reopenable-state.model.ts';

interface ReopenBindingInput {
  readonly reason: string;
  readonly actor: string;
  readonly quarantineLenses: ReadonlyArray<string>;
}

const describeRole = ({ role, lens, order, subjectHash, artifactDigest, resultHash }: ReopenedRole): string =>
  [role, lens ?? '', order, subjectHash, artifactDigest, resultHash].join(':');

// The maintainer signs what is about to be quarantined: the text is re-derived from the live record, never stored.
export const renderReopenBinding = (
  revision: string,
  state: ReopenableState,
  removed: ReadonlyArray<ReopenedRole>,
  { reason, actor, quarantineLenses }: ReopenBindingInput,
): string =>
  [
    REOPEN_AUTHORIZATION_SCHEMA,
    `worktree=${state.worktree}`,
    `lineage=${state.lineage}`,
    `revision=${revision}`,
    `target_identity=${state.target.identity}`,
    `quarantine_lenses=${quarantineLenses.toSorted().join(',')}`,
    `removed=${removed.map(describeRole).join(',')}`,
    `actor=${actor}`,
    `reason=${reason}`,
  ].join('\n');

// The length is public; only the same-length content comparison must not exit early.
export const sameAuthorization = (expected: string, given: string): boolean => {
  const left = Buffer.from(expected);
  const right = Buffer.from(given);
  return left.length === right.length && timingSafeEqual(left, right);
};
