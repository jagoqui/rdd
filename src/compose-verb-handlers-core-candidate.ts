import type { RangeRequest, SelectionRequest } from '#compose-verb-handlers-core-candidate.model.ts';
import { untrackedFlagsOf } from '#compose-verb-handlers-core-untracked.ts';
import type { CommandFlags } from '#review-command/domain/parse-command/parse-command.model.ts';

const PROJECTIONS = ['workspace', 'staged'] as const;

// A projection flag outside the capability list is a malformed request, never a silent default.
export const hasInvalidProjection = ({ projection }: CommandFlags): boolean =>
  projection !== undefined && !PROJECTIONS.some((known) => known === projection);

// The overlay is a base ref plus the live worktree: it needs the base, and excludes the committed-only and staged reads.
export const hasInvalidOverlay = (flags: CommandFlags): boolean =>
  flags['workspace-overlay'] === 'true' &&
  (flags['base-ref'] === undefined || flags['committed-only'] === 'true' || flags['projection'] === 'staged');

// A base ref reads committed trees and the overlay reads the worktree, so the index projection has nothing to apply to:
// refusing it beats quietly answering a workspace range under a START that echoes `--projection=staged`.
export const hasStagedBaseRange = (flags: CommandFlags): boolean =>
  flags['projection'] === 'staged' && flags['base-ref'] !== undefined;

export const rangeRequestOf = (flags: CommandFlags): RangeRequest => {
  const { agent, projection: requested } = flags;
  const projection = PROJECTIONS.find((known) => known === requested);
  const untracked = untrackedFlagsOf(flags);
  return {
    ...(untracked.kind === 'declared' ? { untracked: untracked.declaration } : {}),
    ...(projection === undefined ? {} : { projection }),
    committedOnly: flags['committed-only'] === 'true',
    ...(flags['workspace-overlay'] === 'true' ? { workspaceOverlay: true } : {}),
    ...(flags['base-ref'] === undefined ? {} : { baseRef: flags['base-ref'] }),
    ...(flags['escalate-item'] === undefined ? {} : { escalateItem: flags['escalate-item'] }),
    ...(flags['escalate-reason'] === undefined ? {} : { escalateReason: flags['escalate-reason'] }),
    ...(agent === undefined ? {} : { agent }),
  };
};

export const selectionRequestOf = (flags: CommandFlags): SelectionRequest => {
  const { focus, lenses, locale } = flags;
  return {
    ...(focus === undefined ? {} : { focus }),
    ...(lenses === undefined ? {} : { lenses: lenses.split(',') }),
    ...(flags['lenses-reason'] === undefined ? {} : { lensesReason: flags['lenses-reason'] }),
    ...(locale === undefined ? {} : { locale }),
  };
};
