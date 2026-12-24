import { REVIEW_CONTRACT_ID } from '#review-start/domain/start-arguments/start-arguments.constants.ts';
import type { StartArgument, StartArgumentsInput } from '#review-start/domain/start-arguments/start-arguments.model.ts';

const entry = (name: string, value: string | undefined): ReadonlyArray<StartArgument> =>
  value === undefined ? [] : [{ name, value }];

// The declaration travels with the START so the lineage replays with the same answer about the untracked files.
const untrackedEntries = (declaration: StartArgumentsInput['untracked']): ReadonlyArray<StartArgument> =>
  declaration === undefined
    ? []
    : [
        { name: 'untracked-scope', value: declaration.scope },
        { name: 'expected-untracked-inventory', value: declaration.expectedInventory },
        ...declaration.paths.map((value) => ({ name: 'intended-untracked', value })),
      ];

const head = (input: Omit<StartArgumentsInput, 'targetEvidence'>): ReadonlyArray<StartArgument> => [
  { name: 'contract', value: REVIEW_CONTRACT_ID },
  ...entry('agent', input.agent),
];

const tail = (input: Omit<StartArgumentsInput, 'targetEvidence'>): ReadonlyArray<StartArgument> => [
  ...entry('base-ref', input.baseRef),
  ...entry('committed-only', input.committedOnly === true ? 'true' : undefined),
  ...entry('workspace-overlay', input.workspaceOverlay === true ? 'true' : undefined),
  ...untrackedEntries(input.untracked),
  ...entry('projection', input.projection === 'staged' ? 'staged' : undefined),
  ...entry('focus', input.focus),
  ...entry('lenses', input.lenses === undefined || input.lenses.length === 0 ? undefined : input.lenses.join(',')),
  ...entry('lenses-reason', input.lensesReason),
  ...entry('escalate-item', input.escalateItem === undefined ? undefined : String(input.escalateItem)),
  ...entry('escalate-reason', input.escalateReason),
  ...entry('locale', input.locale),
];

export const buildStartArguments = (input: StartArgumentsInput): ReadonlyArray<StartArgument> => [
  ...head(input),
  { name: 'target-evidence', value: input.targetEvidence },
  ...tail(input),
];

// The arguments of a STATUS that asks the same question again: the START arguments without the target evidence, which
// does not exist yet while the untracked files are still unanswered.
export const buildStatusArguments = (
  input: Omit<StartArgumentsInput, 'targetEvidence'>,
): ReadonlyArray<StartArgument> => [...head(input), ...tail(input)];
