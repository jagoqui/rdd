import type { UntrackedFlags } from '#compose-verb-handlers-core-untracked.model.ts';
import type { CommandFlags } from '#review-command/domain/parse-command/parse-command.model.ts';

const SELECTION_SCHEMA = 'rdd.review-intended-untracked-selection/v1';
const DIGEST = /^sha256:[0-9a-f]{64}$/u;
const PATH_SEPARATOR = '\0';
const MANUAL_FLAGS = ['untracked-scope', 'expected-untracked-inventory', 'intended-untracked'] as const;

const INVALID: UntrackedFlags = { kind: 'invalid' };

const declared = (scope: unknown, expected: unknown, paths: unknown): UntrackedFlags => {
  if (
    (scope !== 'exclude' && scope !== 'select') ||
    typeof expected !== 'string' ||
    !DIGEST.test(expected) ||
    !Array.isArray(paths) ||
    paths.some((path) => typeof path !== 'string' || path === '') ||
    new Set(paths).size !== paths.length ||
    (scope === 'exclude' ? paths.length !== 0 : paths.length === 0)
  ) {
    return INVALID;
  }
  return { kind: 'declared', declaration: { scope, expectedInventory: expected, paths: paths.map(String) } };
};

const fromSelection = (raw: string): UntrackedFlags => {
  let value: unknown;
  try {
    value = JSON.parse(raw);
  } catch {
    return INVALID;
  }
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return INVALID;
  }
  const record: Record<string, unknown> = Object.fromEntries(Object.entries(value));
  const keys = Object.keys(record).sort().join();
  const allowed = ['expected_untracked_inventory', 'intended_untracked', 'schema', 'untracked_scope'].join();
  return record['schema'] === SELECTION_SCHEMA && keys === allowed
    ? declared(record['untracked_scope'], record['expected_untracked_inventory'], record['intended_untracked'])
    : INVALID;
};

const fromManualFlags = (flags: CommandFlags): UntrackedFlags => {
  const list = flags['intended-untracked'];
  return declared(
    flags['untracked-scope'],
    flags['expected-untracked-inventory'],
    list === undefined ? [] : list.split(PATH_SEPARATOR),
  );
};

// The declaration the caller makes about the untracked files of the worktree: either the three manual flags or one
// schema-bound selection, never both. It is a malformed request on the staged projection (which never reads the
// worktree) and `select` is meaningless for a committed range (which never reads it either).
export const untrackedFlagsOf = (flags: CommandFlags): UntrackedFlags => {
  const selection = flags['intended-untracked-selection'];
  const manual = MANUAL_FLAGS.some((name) => flags[name] !== undefined);
  if (selection === undefined && !manual) {
    return { kind: 'absent' };
  }
  if ((selection !== undefined && manual) || flags['projection'] === 'staged') {
    return INVALID;
  }
  const parsed = selection === undefined ? fromManualFlags(flags) : fromSelection(selection);
  const rangeOnly =
    flags['committed-only'] === 'true' || (flags['base-ref'] !== undefined && flags['workspace-overlay'] !== 'true');
  return parsed.kind === 'declared' && rangeOnly && parsed.declaration.scope === 'select' ? INVALID : parsed;
};

export const hasInvalidUntracked = (flags: CommandFlags): boolean => untrackedFlagsOf(flags).kind === 'invalid';
