import type { RangeRequest, SelectionRequest } from '#compose-verb-handlers-core-candidate.model.ts';
import type { CommandFlags } from '#review-command/domain/parse-command/parse-command.model.ts';

export const rangeRequestOf = (flags: CommandFlags): RangeRequest => {
  const { agent } = flags;
  return {
    committedOnly: flags['committed-only'] === 'true',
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
