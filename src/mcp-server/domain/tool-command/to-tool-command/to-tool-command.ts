import type { AssessToolInput, ToolCall } from '#mcp-server/domain/tool-command/tool-command.model.ts';
import { matchBy } from '#shared/domain/match-kind/match-kind.ts';

const assessFlags = ({
  base_ref: baseRef,
  committed_only: committedOnly,
  escalate_item: item,
  escalate_reason: reason,
}: AssessToolInput): ReadonlyArray<string> => [
  ...(baseRef === undefined ? [] : [`--base-ref=${baseRef}`]),
  ...(committedOnly === true ? ['--committed-only'] : []),
  ...(item === undefined ? [] : [`--escalate-item=${item}`]),
  ...(reason === undefined ? [] : [`--escalate-reason=${reason}`]),
];

// Every typed tool becomes the same token list the `review` tool takes: one door, one contract.
export const toToolCommand = (call: ToolCall): ReadonlyArray<string> => {
  return matchBy('tool', call, {
    review: ({ input }): ReadonlyArray<string> => input.command,
    review_mode_status: () => ['mode', 'status'],
    review_capabilities: ({ input }) =>
      input.contract === undefined ? ['capabilities'] : ['capabilities', `--contract=${input.contract}`],
    review_assess: ({ input }) => ['assess', ...assessFlags(input)],
  });
};
