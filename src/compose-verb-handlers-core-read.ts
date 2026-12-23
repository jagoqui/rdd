import { assessCandidate } from '#assessment/application/assess-candidate/assess-candidate.use-case.ts';
import { canonicalWorktreePath, createAssessmentPorts } from '#compose-assessment.ts';
import { credentialsOf } from '#compose-credentials.ts';
import { rangeRequestOf } from '#compose-verb-handlers-core-candidate.ts';
import type { CoreVerbHandlersOptions } from '#compose-verb-handlers-core-options.model.ts';
import { completed, refused, requestInvalid } from '#compose-verb-handlers-core-result.ts';
import { PUBLISHED_SCHEMAS } from '#compose-verb-handlers-core-schemas.constants.ts';
import { hasInvalidUntracked } from '#compose-verb-handlers-core-untracked.ts';
import type { ModeCommand } from '#mode/application/mode-command/mode-command.model.ts';
import { runModeCommand } from '#mode/application/run-mode-command/run-mode-command.use-case.ts';
import { createLocalModePorts } from '#mode/infrastructure/local-mode-ports/create-local-mode-ports.ts';
import { describeCapabilities } from '#review-capabilities/application/describe-capabilities/describe-capabilities.use-case.ts';
import type { VerbHandler } from '#review-command/application/ports/verb-handlers.port.ts';
import type { CommandFlags } from '#review-command/domain/parse-command/parse-command.model.ts';

const MODE_CHANGES = ['enable', 'disable'] as const;
const MODE_SCOPES = ['global', 'clone'] as const;

type ModeParse = { readonly command: ModeCommand } | { readonly invalidField: string };

const parseModeCommand = ({
  action = 'status',
  scope,
  'expected-revision': expectedRevision,
}: CommandFlags): ModeParse => {
  if (action === 'status') {
    return { command: { action } };
  }
  const change = MODE_CHANGES.find((known) => known === action);
  const level = MODE_SCOPES.find((known) => known === scope);
  if (change === undefined) {
    return { invalidField: 'action' };
  }
  if (level === undefined) {
    return { invalidField: 'scope' };
  }
  return {
    command:
      level === 'global'
        ? { action: change, scope: level }
        : { action: change, scope: level, ...(expectedRevision === undefined ? {} : { expectedRevision }) },
  };
};

export const createModeHandler =
  (options: CoreVerbHandlersOptions): VerbHandler =>
  async ({ flags }) => {
    const parsed = parseModeCommand(flags);
    if ('invalidField' in parsed) {
      return requestInvalid('review.mode', parsed.invalidField);
    }
    const worktree = await canonicalWorktreePath(options.worktree);
    const result = await runModeCommand(createLocalModePorts(options), worktree, parsed.command);
    return result.outcome === 'refused' ? refused('review.mode', result) : completed(result.status);
  };

export const createCapabilitiesHandler =
  (options: CoreVerbHandlersOptions): VerbHandler =>
  async ({ flags: { contract } }) => {
    const credentials = credentialsOf(options);
    const outcome = await describeCapabilities(
      {
        declaration: {
          read: async () => ({
            ...options.identity,
            reviewerBackend: { id: 'llm-api', credentialConfigured: (await credentials.apiKey()) !== undefined },
          }),
        },
      },
      { contract },
    );
    return outcome.kind === 'described' ? completed(outcome.wire) : refused('review.capabilities', outcome);
  };

export const createAssessHandler =
  (options: CoreVerbHandlersOptions): VerbHandler =>
  async ({ flags }) => {
    if (hasInvalidUntracked(flags)) {
      return requestInvalid('review.assess', 'untracked-scope');
    }
    const ports = await createAssessmentPorts(options.fs, options.worktree, {
      env: options.env,
      homeDir: options.homeDir,
    });
    const outcome = await assessCandidate(ports, rangeRequestOf(flags));
    return outcome.outcome === 'assessed' ? completed(outcome.wire) : refused('review.assess', outcome);
  };

export const createSchemaHandler =
  (): VerbHandler =>
  async ({ flags }) => {
    const { name } = flags;
    const schema = name === undefined ? undefined : PUBLISHED_SCHEMAS.get(name);
    return schema === undefined ? requestInvalid('review.schema', 'name') : completed(schema);
  };
