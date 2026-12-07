import type { AbandonRequest } from '#review-abandon/domain/abandon-request/abandon-request.model.ts';
import type {
  AbandonableAuthority,
  AbandonableState,
} from '#review-abandon/domain/abandonable-authority/abandonable-authority.model.ts';
import { ABANDON_AUTHORIZATION_SCHEMA } from '#review-abandon/domain/render-abandon-binding/render-abandon-binding.constants.ts';

const capturedLensNames = ({ capture }: AbandonableState): string =>
  (capture?.admittedRoles ?? [])
    .filter(({ role }) => role === 'lens')
    .toSorted((left, right) => left.order - right.order)
    .flatMap(({ lens }) => (lens === undefined ? [] : [lens]))
    .join(',');

const holdsFindings = (value: Record<string, unknown>): boolean => {
  const findings = Reflect.get(value, 'findings');
  return Array.isArray(findings) && findings.length > 0;
};

const hasFindings = ({ capture }: AbandonableState): boolean =>
  (capture?.admittedRoles ?? []).some(({ value }) => holdsFindings(value));

// The maintainer signs what is about to be discarded: the binding is re-derived from the live record, never stored.
export const renderAbandonBinding = (
  { revision, state }: AbandonableAuthority,
  { reason, actor }: Pick<AbandonRequest, 'reason' | 'actor'>,
): string =>
  [
    ABANDON_AUTHORIZATION_SCHEMA,
    `lineage=${state.lineage}`,
    `revision=${revision}`,
    `snapshot_identity=${state.capture?.correction?.snapshot ?? state.target.identity}`,
    `reason=${reason}`,
    `captured_lens_results=${capturedLensNames(state)}`,
    `findings_present=${hasFindings(state)}`,
    `actor=${actor.trim()}`,
  ].join('\n');
